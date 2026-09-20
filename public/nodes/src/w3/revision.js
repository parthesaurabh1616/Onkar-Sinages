/* =========================================================================
   w3/revision.js — W3's revision engine, and the view the application renders
   from it. M010.2.

   OWNER: W3-ncert. An additive module, in the pattern of W2's w2/pyq.js. It
   imports nothing, and no W1 file imports it until W1 chooses to. It is pure:
   no DOM, no network, no browser storage, no store and NO CLOCK. The caller
   passes the spec, the item, the learner record and the evaluation time, so
   the same inputs always give the same output, W3's tests execute it exactly
   as the browser would, and it has no way to write anything.

   WHY IT EXISTS
   W3's engine, pipelines/ncert/revision_engine.py, is authoritative, but it
   runs where there is no learner data: that lives in the browser. W1
   transcribed the engine into app/revision.js against the 17 fixtures then
   published. In M010.2 W3 compared the two over every learner record W1's
   vocabularies can produce, and they disagreed on reachable records: a
   request for revision after a recall attempt, a completion that predates a
   reopening, the order of the priority parts, and the "seen N times" reason.
   This module is W3's own implementation of its engine, checked against the
   Python engine on every one of those records, so the application can show
   the engine's exact state, priority and reasons.

   NOTHING HERE IS A NEW RULE
   Every parameter - the interval, the overdue cap, the ten weights and their
   reasons, the self-report table and the value sets - is read from the spec
   the caller passes. The transition order, the component conditions and the
   reason wording are the Python engine's. The view adds three lookups keyed
   only by the state the engine returned: a recommended action code, whether
   that state asks for revision, and the state's published meaning. None of
   them changes a state, a priority or which items are listed.

   FAIL CLOSED
   A spec other than the one implemented, a missing item id or evaluation
   time, an assessment mode the spec does not register, or a declaration
   outside the item's registered vocabulary yields a refusal with its reason.
   Nothing is guessed and nothing is created in its place.
   ========================================================================= */

function deepFreeze(o) {
  if (o === null || typeof o !== 'object' || Object.isFrozen(o)) return o;
  for (const k of Object.keys(o)) deepFreeze(o[k]);
  return Object.freeze(o);
}

const IMPLEMENTS = deepFreeze({
  spec_id: 'SPEC:revision-engine',
  spec_version: '1.1.1',
  engine: 'ncert-revision-state-engine@v1.1.1',
});

const VIEW = 'W3-REVISION-UI@1.0.0';

export const W3_REVISION = deepFreeze({
  version: '1.0.0',
  owner: 'W3-ncert',
  view: VIEW,
  implements: IMPLEMENTS,
  authoritative_engine: 'pipelines/ncert/revision_engine.py',
  contract: 'canonical/ncert/contracts/revision-ui-contract.json',
  reads: 'the W3 revision-engine spec, one item, its learner record and the '
       + 'evaluation time - all passed in by the caller',
});

const SA_MODE = 'SELF_ASSESSMENT_AGAINST_REVEALED_SOURCE';
const SR_MODE = 'SELF_REPORT_NO_REFERENT';
const DAY_MS = 86400000;
const WHY_QUESTION = 'Why is this item appearing in revision?';

/* One code per engine state. The only states that ask for revision are the
   two the spec describes as flagged: UNCERTAIN and REVISION_DUE. */
export const RECOMMENDED_ACTIONS = deepFreeze({
  NEW: { code: 'START', needs_revision: false },
  EXPOSED: { code: 'CONTINUE', needs_revision: false },
  RECALL_ATTEMPTED: { code: 'CONTINUE', needs_revision: false },
  UNCERTAIN: { code: 'REVISE', needs_revision: true },
  REVISION_DUE: { code: 'REVISE', needs_revision: true },
  REVISITED: { code: 'NONE', needs_revision: false },
  NOT_ELIGIBLE: { code: 'NONE', needs_revision: false },
});

export const ACTION_MEANINGS = deepFreeze({
  START: 'no study event is recorded for this item yet',
  CONTINUE: 'the item has been opened and the engine flags nothing about it',
  REVISE: 'the engine flags this item for revision; its reasons say why',
  NONE: 'the engine asks nothing of the learner for this item',
});

export const QUEUE_ORDER = deepFreeze([
  'priority total, highest first',
  'last exposure, most recent first',
  'item id, ascending',
]);

/* ---------------------------------------------------------------- time --- */
/* Python's engine reads ISO-8601 with datetime.fromisoformat and treats a
   time without a zone as UTC; so does this. */
function parseTs(ts) {
  if (ts === null || ts === undefined || ts === '') return null;
  const s = String(ts);
  const zoned = /(Z|z|[+-]\d{2}:?\d{2})$/.test(s);
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(s);
  const t = Date.parse(zoned || dateOnly ? s : s + 'Z');
  return Number.isNaN(t) ? null : t;
}

/* whole days, floored; null means no timestamp, never zero days */
function daysSince(ts, nowMs) {
  const t = parseTs(ts);
  if (t === null) return null;
  return Math.max(0, Math.floor((nowMs - t) / DAY_MS));
}

const has = v => v !== null && v !== undefined;
const up = v => String(v).toUpperCase();

function revisedSince(rev, exp) {
  const r = parseTs(rev.declared_at);
  const e = parseTs(exp.last_seen);
  if (r === null || e === null) return null;
  return r >= e;
}

/* -------------------------------------------------------------- signals --- */
function readSignals(spec, record, nowMs) {
  const rec = record || {};
  const exp = rec.exposure || {};
  const resp = rec.response || {};
  const conf = rec.confidence || {};
  const selfa = rec.self_assessment || {};
  const rev = rec.revision || {};
  const selfr = rec.self_report || {};
  const confV = conf.value;
  const selfV = selfa.value;
  const reportV = selfr.value;
  const interval = spec.interval_days;
  const days = daysSince(exp.last_seen, nowMs);
  const mode = rec.assessment_mode || (rec.item || {}).assessment_mode || null;

  const sa = spec.self_assessment;
  const weak = new Set([...sa.weak_values, ...sa.legacy_aliases.weak]);
  const strong = new Set([...sa.strong_values, ...sa.legacy_aliases.strong]);
  const low = new Set(spec.confidence.low_values);
  const high = new Set(spec.confidence.high_values);
  const count = Math.trunc(Number(exp.count) || 0);

  return {
    exposure_count: count,
    ever_exposed: exp.state === 'EXPOSED' || count > 0,
    days_since_last_exposure: days,
    recently_seen: days !== null && days <= interval,
    recall_attempted: resp.state === 'ATTEMPTED',
    confidence_declared: has(confV) ? up(confV) : null,
    confidence_low: has(confV) && low.has(up(confV)),
    confidence_high: has(confV) && high.has(up(confV)),
    self_assessment: has(selfV) ? up(selfV) : null,
    self_assessed_weak: has(selfV) && weak.has(up(selfV)),
    self_assessed_strong: has(selfV) && strong.has(up(selfV)),
    self_report: has(reportV) ? up(reportV) : null,
    self_reported_unfamiliar: String(reportV).toUpperCase() === 'UNFAMILIAR',
    self_reported_partly_familiar: String(reportV).toUpperCase() === 'PARTLY_FAMILIAR',
    self_reported_familiar: String(reportV).toUpperCase() === 'FAMILIAR',
    self_report_has_checkable_referent: false,
    self_report_is_about: 'recognition; the item reveals nothing, so there is no '
                        + 'referent to check it against',
    assessment_mode: mode,
    assessment_mode_known: mode ? spec.assessment_modes.includes(mode) : null,
    revision_declared: has(rev.state) ? rev.state : null,
    revision_complete: rev.state === 'COMPLETE',
    revision_unresolved: rev.state === 'UNRESOLVED',
    revision_needed_declared: rev.state === 'NEEDED',
    revised_at: has(rev.declared_at) ? rev.declared_at : null,
    revised_since_last_exposure: revisedSince(rev, exp),
    platform_assessment: (rec.platform_assessment || {}).state || 'UNAVAILABLE',
  };
}

/* ------------------------------------------------------ the state machine --- */
function deriveState(spec, sig) {
  const interval = spec.interval_days;
  if (!sig.ever_exposed) {
    return ['NEW', ['never exposed: no study event has been recorded']];
  }
  if (sig.revision_unresolved) {
    return ['UNCERTAIN', ['the learner declared this unresolved']];
  }
  if (sig.self_assessed_weak) {
    return ['UNCERTAIN', ['the learner judged their own recall weak after seeing the source']];
  }
  if (sig.revision_needed_declared) {
    return ['REVISION_DUE', ['the learner asked for this to be revised']];
  }
  if (sig.revision_complete) {
    if (sig.revised_since_last_exposure === false) {
      return ['REVISION_DUE', ['revision was marked complete, but the item has been seen '
                              + 'again since - the completion predates the latest exposure']];
    }
    return ['REVISITED', ['the learner marked revision complete, and nothing has happened since']];
  }
  const days = sig.days_since_last_exposure;
  if (days !== null && days > interval) {
    const why = [`${days} days since the last exposure, past the declared ${interval}-day interval`];
    if (sig.recall_attempted) why.push('recall was attempted and has not been revisited since');
    if (sig.confidence_low) why.push('confidence was declared low before the reveal');
    return ['REVISION_DUE', why];
  }
  if (sig.confidence_low && sig.recall_attempted) {
    return ['UNCERTAIN', ['recall was attempted with low declared confidence']];
  }
  if (sig.recall_attempted) {
    const why = ['recall was attempted'];
    if (sig.confidence_high) why.push('confidence was declared high before the reveal');
    if (sig.self_assessed_strong) why.push('the learner judged their recall strong');
    if (days !== null) why.push(`last seen ${days} day(s) ago, inside the ${interval}-day interval`);
    return ['RECALL_ATTEMPTED', why];
  }
  const why = ['seen but no recall attempted'];
  if (days !== null) why.push(`last seen ${days} day(s) ago`);
  if (sig.exposure_count > 1) why.push(`seen ${sig.exposure_count} times`);
  return ['EXPOSED', why];
}

/* --------------------------------------------------------------- priority --- */
function derivePriority(spec, sig, state) {
  const comps = spec.priority_components;
  const interval = spec.interval_days;
  const cap = spec.overdue_cap_days;
  const parts = [];
  const add = (name, times = 1) => {
    const c = comps[name];
    if (!c) throw new Error(`the spec publishes no priority component ${name}`);
    parts.push({ component: name, weight: c.weight, count: times,
                 contribution: c.weight * times, why: c.why });
  };

  if (state === 'NOT_ELIGIBLE') {
    return { total: 0, components: [],
             explanation: 'not revision-eligible, so it is never ranked' };
  }
  if (!sig.ever_exposed) add('never_studied');
  if (sig.revision_unresolved) add('learner_declared_unresolved');
  if (sig.self_assessed_weak) add('self_assessed_weak');
  if (sig.confidence_low) add('confidence_low_before_reveal');
  if (sig.recall_attempted && sig.revised_since_last_exposure !== true) {
    add('recall_attempted_never_revisited');
  }
  if (sig.revision_needed_declared) add('learner_declared_revision_needed');
  if (sig.revision_complete && sig.revised_since_last_exposure === false) {
    add('completion_predates_latest_exposure');
  }
  /* recognition, never correctness: the spec's own table names the component */
  const table = spec.self_report.priority_contribution;
  const component = sig.self_report !== null
    && Object.prototype.hasOwnProperty.call(table, sig.self_report)
    ? table[sig.self_report] : null;
  if (component) add(component);

  const days = sig.days_since_last_exposure;
  if (days !== null && days > interval) {
    const overdue = Math.min(days - interval, cap);
    if (overdue) add('overdue_days', overdue);
  }

  const total = parts.reduce((sum, p) => sum + p.contribution, 0);
  if (state === 'REVISION_DUE' && total === 0) {
    throw new Error('REVISION_DUE with priority 0: some path reaches this state that no '
                    + 'priority component covers. Add the component; do not add a floor.');
  }
  const explanation = parts.length
    ? parts.map(p => `${p.component} (+${p.contribution})`).join('; ')
    : 'no component fired: nothing about this item is overdue or flagged';
  return { total, components: parts, explanation };
}

/* ------------------------------------------------------ declaration state --- */
function declarationState(sig, eligible) {
  if (!eligible) return ['NOT_ELIGIBLE', 'this item is not revisable material'];
  if (!sig.ever_exposed) return ['NOT_STUDIED', 'no study event has been recorded'];
  if (sig.revision_unresolved) {
    return ['LEARNER_FLAGGED_UNRESOLVED', 'the learner flagged this as unresolved'];
  }
  if (sig.revision_needed_declared) {
    return ['LEARNER_REQUESTED_REVISION', 'the learner asked for this to be revised'];
  }
  if (sig.revision_complete) {
    return ['LEARNER_MARKED_COMPLETE', 'the learner marked revision complete'];
  }
  if (sig.self_assessment) {
    return ['LEARNER_DECLARED',
            `the learner declared recall as ${sig.self_assessment} against the revealed source`];
  }
  if (sig.self_report) {
    return ['LEARNER_DECLARED',
            `the learner reported the question read as ${sig.self_report} - a report about `
            + 'recognition, with nothing revealed to check it against'];
  }
  if (sig.recall_attempted) {
    return ['AWAITING_SELF_ASSESSMENT',
            'recall was attempted and no self-assessment has been declared'];
  }
  return ['NO_DECLARATION', 'seen, with nothing declared'];
}

function sentence(state, reasons, priority) {
  let body = reasons.map(r => `\n- ${r}`).join('');
  if (priority.components.length) {
    body += `\npriority ${priority.total} = ${priority.explanation}`;
  }
  return `${state} because:${body}`;
}

/* ------------------------------------------------------------- refusals --- */
function specProblem(spec) {
  if (!spec || typeof spec !== 'object') return 'no W3 revision spec was passed';
  if (spec.id !== IMPLEMENTS.spec_id || spec.spec_version !== IMPLEMENTS.spec_version
      || spec.engine !== IMPLEMENTS.engine) {
    return `this module implements ${IMPLEMENTS.spec_id} ${IMPLEMENTS.spec_version} `
         + `(${IMPLEMENTS.engine}); it was given ${spec.id} ${spec.spec_version} (${spec.engine})`;
  }
  return null;
}

function itemProblem(item) {
  return item && typeof item.id === 'string' && item.id
    ? null : 'an item with a string id is required';
}

function timeProblem(evaluatedAt) {
  return parseTs(evaluatedAt) === null
    ? 'evaluatedAt must be an ISO-8601 time; this module reads no clock' : null;
}

/* W3's ruling on CONF:w1-w2:declaration-setter-accepts-any-item-kind. The
   engine stays mode-agnostic, as its spec says; the view is where a
   declaration outside the item's registered vocabulary is stopped. */
function declarationProblem(spec, item, record) {
  const mode = item.assessment_mode;
  if (!spec.assessment_modes.includes(mode)) {
    return `assessment mode ${mode} is not registered in the W3 revision spec, so no `
         + 'declaration on this record is read';
  }
  const r = record || {};
  const sa = (r.self_assessment || {}).value;
  const sr = (r.self_report || {}).value;
  if (mode === SR_MODE && has(sa)) {
    return 'a self-assessment is recorded on an item whose only declaration is a self-report';
  }
  if (mode === SA_MODE && has(sr)) {
    return 'a self-report is recorded on an item whose declaration is a self-assessment '
         + 'against the revealed source';
  }
  if (has(sa) && !spec.self_assessment.values.includes(sa)) {
    return `${sa} is not in the self-assessment vocabulary `
         + spec.self_assessment.values.join(' / ');
  }
  if (has(sr) && !spec.self_report.values.includes(sr)) {
    return `${sr} is not in the self-report vocabulary ${spec.self_report.values.join(' / ')}`;
  }
  const rs = (r.revision || {}).state;
  const allowed = (spec.vocabularies_read_from_w1 || {})['revision.state'] || [];
  if (has(rs) && !allowed.includes(rs)) {
    return `${rs} is not a revision state in the learner vocabulary ${allowed.join(' / ')}`;
  }
  return null;
}

function refusal(item, reason) {
  return deepFreeze({
    view: VIEW, refused: true,
    item_id: item && typeof item.id === 'string' ? item.id : null,
    reason,
  });
}

/* =========================================================================
   evaluate - the engine, for one item. The output has the Python engine's
   shape: state, declaration_state, declaration_reason, reasons, signals,
   priority {total, components, explanation} and recommendation.
   ========================================================================= */
export function evaluate(spec, item, record, evaluatedAt) {
  const problem = specProblem(spec) || itemProblem(item) || timeProblem(evaluatedAt);
  if (problem) return refusal(item, problem);
  const nowMs = parseTs(evaluatedAt);
  /* the item's registered mode is read when the record carries none, as the
     application supplies it; the mode changes no rule */
  const rec = record && !record.assessment_mode && item.assessment_mode
    ? Object.assign({}, record, { assessment_mode: item.assessment_mode }) : record;
  const sig = readSignals(spec, rec, nowMs);

  if (!item.revision_eligible) {
    return {
      engine: spec.engine, schema: spec.schema, target_id: item.id,
      state: 'NOT_ELIGIBLE',
      declaration_state: 'NOT_ELIGIBLE',
      declaration_reason: 'this item is not revisable material',
      reasons: [item.revision_ineligible_because
                || 'this item is not revision-eligible: only VERIFIED_KNOWLEDGE and '
                   + 'SOURCE_STATED material may drive revision'],
      signals: sig,
      priority: derivePriority(spec, sig, 'NOT_ELIGIBLE'),
      recommendation: null,
    };
  }
  const [state, reasons] = deriveState(spec, sig);
  const priority = derivePriority(spec, sig, state);
  const [dState, dReason] = declarationState(sig, true);
  return {
    engine: spec.engine, schema: spec.schema, target_id: item.id,
    state,
    declaration_state: dState,
    declaration_reason: dReason,
    reasons,
    signals: sig,
    priority,
    recommendation: sentence(state, reasons, priority),
  };
}

/* =========================================================================
   revisionItem - the stable, read-only view of one item for the UI.
   ========================================================================= */
export function revisionItem(spec, item, record, evaluatedAt) {
  const problem = specProblem(spec) || itemProblem(item) || timeProblem(evaluatedAt)
    || (item.revision_eligible ? declarationProblem(spec, item, record) : null);
  if (problem) return refusal(item, problem);

  let res;
  try {
    res = evaluate(spec, item, record, evaluatedAt);
  } catch (err) {
    return refusal(item, `the engine refused this record: ${err.message}`);
  }

  const r = record || {};
  const mode = item.assessment_mode || null;
  const eligible = res.state !== 'NOT_ELIGIBLE';
  const action = RECOMMENDED_ACTIONS[res.state];
  const parts = res.priority.components.map(p => ({
    component: p.component, weight: p.weight, count: p.count,
    contribution: p.contribution, why: p.why,
  }));
  const value = x => (x && has(x.value) ? x.value : null);
  const at = x => (x && x.declared_at ? x.declared_at : null);
  const declField = mode === SR_MODE ? 'self_report' : 'self_assessment';

  return deepFreeze({
    view: VIEW,
    refused: false,
    item_id: item.id,
    item_kind: item.kind || null,
    concept: item.concept || null,
    assessment_mode: mode,
    eligibility: {
      eligible,
      basis: item.eligibility_basis || (eligible ? null : res.reasons[0]),
    },
    opened: res.signals.ever_exposed,
    state: res.state,
    state_meaning: (spec.state_meanings || {})[res.state] || null,
    needs_revision: action.needs_revision,
    recommended_action: { code: action.code, meaning: ACTION_MEANINGS[action.code] },
    priority: { total: res.priority.total, parts, explanation: res.priority.explanation },
    reasons: res.reasons.slice(),
    declaration: eligible ? {
      state: res.declaration_state,
      reason: res.declaration_reason,
      vocabulary: declField,
      has_checkable_referent: mode === SA_MODE,
      referent: mode === SA_MODE ? spec.self_assessment.referent : null,
      means: mode === SR_MODE
        ? spec.self_report.means
        : `recall judged by the learner against ${spec.self_assessment.referent}`,
      recorded: {
        confidence: { value: value(r.confidence), declared_at: at(r.confidence) },
        [declField]: { value: value(r[declField]), declared_at: at(r[declField]) },
        revision: { state: (r.revision && r.revision.state) || 'NOT_SET',
                    declared_at: at(r.revision) },
      },
      self_report_changes_state: mode === SR_MODE
        ? spec.self_report.causes_state_transition : null,
    } : null,
    why: {
      question: WHY_QUESTION,
      state: res.state,
      reasons: res.reasons.slice(),
      priority: parts.map(p => ({ component: p.component, contribution: p.contribution,
                                  why: p.why })),
      text: res.recommendation,
    },
    last_exposure: (r.exposure && r.exposure.last_seen) || null,
    exposure_count: res.signals.exposure_count,
    platform_assessment: 'UNAVAILABLE',
    engine: res.engine,
    spec_version: spec.spec_version,
    evaluated_at: String(evaluatedAt),
  });
}

/* the UI's question, answered with the engine's own words */
export function whyInRevision(spec, item, record, evaluatedAt) {
  const v = revisionItem(spec, item, record, evaluatedAt);
  return v.refused ? v : v.why;
}

/* =========================================================================
   revisionQueue - every opened item, as the engine evaluates it now.
   entries: [{ item, record }]. An item the engine holds as NEW has never been
   opened and is counted, not listed. Items that are not revisable are listed
   apart, and refusals are returned with their reasons rather than dropped.
   ========================================================================= */
export function revisionQueue(spec, entries, evaluatedAt) {
  const problem = specProblem(spec) || timeProblem(evaluatedAt);
  if (problem) return refusal(null, problem);

  const items = [];
  const notEligible = [];
  const refusals = [];
  let notOpened = 0;
  for (const e of entries || []) {
    const v = revisionItem(spec, e && e.item, e && e.record, evaluatedAt);
    if (v.refused) { refusals.push(v); continue; }
    if (!v.opened) { notOpened += 1; continue; }
    (v.eligibility.eligible ? items : notEligible).push(v);
  }

  const ms = v => {
    const t = parseTs(v.last_exposure);
    return t === null ? -Infinity : t;
  };
  const byId = (a, b) => (a.item_id < b.item_id ? -1 : a.item_id > b.item_id ? 1 : 0);
  items.sort((a, b) => (b.priority.total - a.priority.total)
                       || (ms(b) - ms(a)) || byId(a, b));
  notEligible.sort(byId);

  const counts = {};
  for (const st of spec.states) counts[st] = 0;
  for (const v of items.concat(notEligible)) counts[v.state] += 1;

  return deepFreeze({
    view: VIEW,
    refused: false,
    evaluated_at: String(evaluatedAt),
    order: QUEUE_ORDER.slice(),
    items,
    needs_revision: items.filter(v => v.needs_revision).map(v => v.item_id),
    counts_by_state: counts,
    not_eligible: notEligible,
    refusals,
    not_opened: notOpened,
    engine: spec.engine,
    spec_version: spec.spec_version,
  });
}
