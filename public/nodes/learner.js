/* =========================================================================
   M009-W1 — Learner state.

   FIVE THINGS THAT NEVER SHARE A FIELD:

     1  factual / source truth      NOT HELD HERE. A learner record carries a
                                    target_id and nothing else about the world,
                                    so learner data cannot drift from canonical
                                    truth or leak back into it.
     2  learner response            free text, verbatim, never graded
     3  learner confidence          declared BEFORE the source is revealed
     4  platform assessment         correctness. Present and permanently
                                    UNAVAILABLE while no answer authority exists
     5  revision recommendation     deterministic bookkeeping over the learner's
                                    own declarations. Never a claim about mastery

   Learner self-assessment is a sixth, separate field, declared AFTER the reveal.

   M008 stored `review_state: NEW | REVISITING | SETTLED`, which collapsed
   self-assessment and revision state into one enum. That is replaced. Old
   records are read once and mapped forward; the old key is never written to.

   Storage is localStorage only. There is no write path to canonical storage.
   ========================================================================= */

/* ---- two disjoint vocabularies, chosen by the item's assessment_mode ----
   A RECALL item reveals the source passage, so the learner has something to check
   their declaration against. A PYQ item reveals nothing: no answer exists, so a
   declaration there has NO CHECKABLE REFERENT. Using RECALLED on a PYQ item would
   be a correctness judgement with nothing to judge, and a tally of them would read
   as a score. Separate field, separate words, validated at the setter. */
const SELF_ASSESSMENT_VALUES = ['RECALLED', 'PARTIAL', 'NOT_RECALLED'];
const SELF_REPORT_VALUES = ['FAMILIAR', 'PARTLY_FAMILIAR', 'UNFAMILIAR'];
const ASSESSMENT_MODES = {
  SELF_ASSESSMENT_AGAINST_REVEALED_SOURCE: {
    field: 'self_assessment', values: SELF_ASSESSMENT_VALUES, setter: 'setSelfAssessment',
    label: 'Your self-assessment',
    hint: 'after you look. You are comparing your answer against the passage above.',
  },
  SELF_REPORT_NO_REFERENT: {
    field: 'self_report', values: SELF_REPORT_VALUES, setter: 'setSelfReport',
    label: 'Your self-report',
    hint: 'nothing was revealed, because no verified answer exists. This records how the '
        + 'question read to you. It is not a judgement of whether you were right, because '
        + 'there is nothing here to be right about.',
  },
};
const NO_REFERENT_NOTICE =
  'No checkable referent. Nothing was revealed for this question and no official answer '
  + 'exists, so neither you nor the platform can settle what you just declared. This is a '
  + 'report about recognition, not about correctness, and it is never counted as a score.';

const LEARN_PREFIX = 'pe.learn.';
const OLD_PREFIX = 'pe.perf.';
const _mem = {};

const LStore = {
  read(id) {
    try {
      const v = localStorage.getItem(LEARN_PREFIX + id);
      if (v) return JSON.parse(v);
    } catch (e) { if (_mem[id]) return _mem[id]; }
    return null;
  },
  write(id, rec) {
    try { localStorage.setItem(LEARN_PREFIX + id, JSON.stringify(rec)); }
    catch (e) { _mem[id] = rec; }
    return rec;
  },
  readOld(id) {
    try {
      const v = localStorage.getItem(OLD_PREFIX + id);
      return v ? JSON.parse(v) : null;
    } catch (e) { return null; }
  },
  ids() {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LEARN_PREFIX)) out.push(k.slice(LEARN_PREFIX.length));
      }
    } catch (e) { out.push(...Object.keys(_mem)); }
    return out;
  },
};

/* ---- the empty record. Every field is separate and every field is explicit. ---- */
function blankLearnerState(id) {
  return {
    schema: '1.0.0',
    target_id: id,
    /* 1 — factual truth is NOT here. Only the id above. */
    exposure: { state: 'NOT_STUDIED', first_seen: null, last_seen: null, count: 0 },
    /* 2 */ response: { state: 'NOT_ATTEMPTED', text: '', submitted_at: null },
    /* 3 */ confidence: { value: null, declared_at: null,
                          note: 'a declaration about the learner, made before the reveal' },
    /* self-assessment: RECALL items only. Has a referent - the revealed passage. */
    self_assessment: { value: null, declared_at: null,
                       note: 'the learner judging their own recall against the revealed source' },
    /* self-report: PYQ items only. Has NO referent, and says so on the record. */
    self_report: { value: null, declared_at: null, referent: 'NONE', checkable: false,
                   why_not_checkable: 'nothing is revealed for a PYQ item and no official '
                     + 'answer exists, so this declaration cannot be settled by anyone',
                   note: 'a report about recognition, never about correctness' },
    /* 4 — structurally present, permanently unavailable */
    platform_assessment: {
      state: 'UNAVAILABLE', verdict: null, available: false,
      blocked_by: 'no authoritative answer evidence exists; W2 reports 0 OFFICIAL_VERIFIED '
                  + 'answers and blocks SCORING on every question',
    },
    /* learner bookkeeping */
    revision: { state: 'NOT_SET', declared_at: null },
    revealed: false,
  };
}

/* ---- forward-map an M008 record without writing to the old key ---- */
function migrateOld(id, old) {
  const r = blankLearnerState(id);
  r.migrated_from = 'pe.perf. (M008)';
  if (old.attempts) {
    r.exposure = { state: 'EXPOSED', first_seen: old.last_seen || null,
                   last_seen: old.last_seen || null, count: old.attempts };
  }
  if (old.response) {
    r.response = { state: 'ATTEMPTED', text: old.response, submitted_at: old.last_seen || null };
  }
  if (old.confidence) r.confidence = { value: old.confidence, declared_at: old.last_seen || null,
                                       note: r.confidence.note };
  // M008's review_state conflated two things. Only the revision half survives;
  // self_assessment is left null because the old record never actually held one.
  if (old.review_state === 'SETTLED') r.revision = { state: 'COMPLETE', declared_at: old.last_seen || null };
  else if (old.review_state === 'REVISITING') r.revision = { state: 'NEEDED', declared_at: old.last_seen || null };
  if (old.unresolved) r.revision = { state: 'UNRESOLVED', declared_at: old.last_seen || null };
  return r;
}

function learnerState(id) {
  const cur = LStore.read(id);
  if (cur) return cur;
  const old = LStore.readOld(id);
  return old ? migrateOld(id, old) : blankLearnerState(id);
}

/* ---- transitions. Each one touches exactly one separation. ---- */
function markExposed(id) {
  const r = learnerState(id);
  const now = new Date().toISOString();
  r.exposure = {
    state: 'EXPOSED',
    first_seen: r.exposure.first_seen || now,
    last_seen: now,
    count: (r.exposure.count || 0) + 1,
  };
  return LStore.write(id, r);
}
function setResponse(id, text) {
  const r = learnerState(id);
  r.response = { state: text ? 'ATTEMPTED' : 'NOT_ATTEMPTED', text: text || '',
                 submitted_at: new Date().toISOString() };
  return LStore.write(id, r);
}
function setConfidence(id, v) {
  const r = learnerState(id);
  r.confidence = { value: v, declared_at: new Date().toISOString(), note: r.confidence.note };
  return LStore.write(id, r);   // touches confidence and nothing else
}
function setSelfAssessment(id, v) {
  // fail closed: a value from the other vocabulary is refused, not coerced
  if (!SELF_ASSESSMENT_VALUES.includes(v)) return learnerState(id);
  const r = learnerState(id);
  r.self_assessment = { value: v, declared_at: new Date().toISOString(),
                        note: r.self_assessment.note };
  return LStore.write(id, r);   // never writes the other declaration fields
}
function setSelfReport(id, v) {
  // fail closed. RECALLED is not a legal self-report, and never becomes one.
  if (!SELF_REPORT_VALUES.includes(v)) return learnerState(id);
  const r = learnerState(id);
  r.self_report = Object.assign({}, r.self_report,
    { value: v, declared_at: new Date().toISOString() });
  return LStore.write(id, r);
}
function setRevision(id, v) {
  const r = learnerState(id);
  r.revision = { state: v, declared_at: new Date().toISOString() };
  return LStore.write(id, r);
}
function setRevealed(id) {
  const r = learnerState(id);
  r.revealed = true;
  return LStore.write(id, r);
}

/* =========================================================================
   5 · REVISION RECOMMENDATION — W3's, not W1's.

   M009 computed a local recommendation here. M010 retires it: W3 publishes the
   revision engine as data (revision-engine-spec.json) precisely so that two
   implementations cannot become two answers to the same question. The rules now
   live in app/revision.js, driven by that spec and checked against W3's own
   fixtures. W1 supplies the learner data and nothing else.
   ========================================================================= */
function revisionFor(id, opts) {
  return revisionState(learnerState(id), opts);
}

/* A revision state is never a statement about knowledge. Rendered wherever one
   is shown, so the distinction is on screen and not only in a document. */
const RECOMMENDATION_DISCLAIMER =
  'A revision state reflects what you told the platform and how long ago, not what '
  + 'the platform knows about your understanding. Nothing here is scored.';

/* ---- roll-up for one concept: counts only, never a percentage of "mastery" ---- */
function conceptLearnerSummary(cid) {
  const pr = PRACTICE(cid);
  if (!pr || !pr.items) return null;
  const rows = pr.items.map(it => ({ it, s: learnerState(it.id) }));
  const count = f => rows.filter(f).length;
  return {
    total: rows.length,
    exposed: count(r => r.s.exposure.state === 'EXPOSED'),
    not_studied: count(r => r.s.exposure.state === 'NOT_STUDIED'),
    attempted: count(r => r.s.response.state === 'ATTEMPTED'),
    confidence: {
      LOW: count(r => r.s.confidence.value === 'LOW'),
      MEDIUM: count(r => r.s.confidence.value === 'MEDIUM'),
      HIGH: count(r => r.s.confidence.value === 'HIGH'),
      not_declared: count(r => !r.s.confidence.value),
    },
    /* the two are reported side by side and NEVER summed: they answer different
       questions, and only one of them has anything to be checked against. */
    self_assessment: {
      _applies_to: 'RECALL items - declared against the revealed source passage',
      RECALLED: count(r => r.s.self_assessment.value === 'RECALLED'),
      PARTIAL: count(r => r.s.self_assessment.value === 'PARTIAL'),
      NOT_RECALLED: count(r => r.s.self_assessment.value === 'NOT_RECALLED'),
      not_declared: count(r => r.it.assessment_mode === 'SELF_ASSESSMENT_AGAINST_REVEALED_SOURCE'
                               && !r.s.self_assessment.value),
    },
    self_report: {
      _applies_to: 'PYQ items - no referent exists; not a measure of correctness',
      FAMILIAR: count(r => (r.s.self_report || {}).value === 'FAMILIAR'),
      PARTLY_FAMILIAR: count(r => (r.s.self_report || {}).value === 'PARTLY_FAMILIAR'),
      UNFAMILIAR: count(r => (r.s.self_report || {}).value === 'UNFAMILIAR'),
      not_declared: count(r => r.it.assessment_mode === 'SELF_REPORT_NO_REFERENT'
                               && !(r.s.self_report || {}).value),
    },
    items_with_a_referent: count(r => (r.it.referent || {}).exists),
    items_without_a_referent: count(r => !(r.it.referent || {}).exists),
    revision: {
      NEEDED: count(r => r.s.revision.state === 'NEEDED'),
      COMPLETE: count(r => r.s.revision.state === 'COMPLETE'),
      UNRESOLVED: count(r => r.s.revision.state === 'UNRESOLVED'),
      NOT_SET: count(r => r.s.revision.state === 'NOT_SET'),
    },
    platform_assessed: 0,           /* structurally zero: no answer authority exists */
    revision_states: rows.reduce((acc, r) => {
      const st = revisionState(r.s, { revision_eligible: true }).state;
      acc[st] = (acc[st] || 0) + 1; return acc;
    }, {}),
    rows,
  };
}
