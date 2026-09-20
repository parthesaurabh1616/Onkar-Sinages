/* =========================================================================
   w2/pyq.js — W2's PYQ selector for the application. M010.2.

   OWNER: W2-pyq. An additive module. It imports nothing from W1, and no W1
   file imports it until W1 chooses to. It is pure: no DOM, no network, no
   browser storage and no store, so W2's tests execute it exactly as the
   browser would, and it has no way to write anything.

   WHY IT EXISTS
   The application's PYQ shard (app/read-model/app-pyq.json) is correctly
   lean: no answer, no explanation, no answer claim. It also carries no source
   tier and no publisher. In W2's interface 1,979 questions are Tier-4 text
   reproduced by unattributed solution compilations and 100 are the Tier-1
   official UPSC paper, and 99 of the compilation questions are the SAME
   printed question as an official one. Without a selector the application
   cannot say which copy it is showing, or that two rows are one question.

   NOTHING HERE COPIES KNOWLEDGE
   - tier and publisher: W2's namespace contract, applied to the namespace the
     shard already carries (PYQ:SRC is Tier 4, PYQ:UPSC is Tier 1)
   - official twin: W2's resolved official number, which the shard already
     carries, joined only when exactly one official question matches
   - paper family: the rule W2 publishes in
     canonical/pyq/structure/pyq-structure.json
   Every rule is re-verified against W2's interface on each run of
   tests/pyq/test_ui_adapter.js.

   FAIL CLOSED
   A non-canonical id, an unknown id, a duplicated id, an unknown namespace or
   an ambiguous twin yields null. Nothing is guessed and nothing is created in
   its place.
   ========================================================================= */

export const W2_PYQ_ADAPTER = Object.freeze({
  version: '1.0.0',
  owner: 'W2-pyq',
  contract: 'canonical/pyq/contracts/pyq-ui-adapter-contract.json',
  reads: 'app/read-model/app-pyq.json, passed in by the caller',
});

/* PYQ:SRC:<document>:Q<nnn>  or  PYQ:UPSC:<year>:<paper>:<set>:Q<nnn> */
export const PYQ_ID_PATTERN =
  /^PYQ:(?:SRC:[a-z0-9-]+:Q\d{3}|UPSC:\d{4}:[A-Z0-9-]+:[A-Z]:Q\d{3})$/;

export function isCanonicalPyqId(id) {
  return typeof id === 'string' && PYQ_ID_PATTERN.test(id);
}

/* ---- authority: W2's namespace contract --------------------------------- */
export const AUTHORITY_BY_NAMESPACE = Object.freeze({
  'PYQ:SRC': Object.freeze({
    tier: 4,
    publisher: null,
    role: 'UNATTRIBUTED_SOLUTION_COMPILATION',
    applies_to: 'the question text and options as a compilation reproduces them',
    is_answer_authority: false,
    basis: 'Reproduced by a solution compilation with no identifiable publisher. '
         + 'Publisher null means Tier 4 (canonical schema, section 7). Its structure '
         + 'was measured against the official paper for 2023 GS-I only.',
    owner: 'W2-pyq',
  }),
  'PYQ:UPSC': Object.freeze({
    tier: 1,
    publisher: 'Union Public Service Commission',
    role: 'OFFICIAL_QUESTION_PAPER',
    applies_to: 'the question text and options only',
    is_answer_authority: false,
    basis: 'Published by UPSC. A question paper carries no answers, so Tier 1 here '
         + 'says nothing about which option is correct.',
    owner: 'W2-pyq',
  }),
});

export function authorityOf(question) {
  const ns = question && question.ns;
  return Object.prototype.hasOwnProperty.call(AUTHORITY_BY_NAMESPACE, ns)
    ? AUTHORITY_BY_NAMESPACE[ns] : null;
}

/* ---- paper family: the rule W2 publishes in pyq-structure.json ---------- */
export function paperFamilyOf(question) {
  const token = String((question && question.paper) || '').toUpperCase();
  if (/^GS-?2(?:-PAPER)?$/.test(token)) return 'CSAT';
  if (/^GS-?(?:1|I)(?:-PAPER)?$/.test(token)) return 'GS-I';
  return null;
}

/* ---- answer: unavailable, and says why ---------------------------------- */
const NO_ANSWER_REASON =
  'No official UPSC answer key is held (ANSWER_AUTHORITY_STATE = '
  + 'ABSENT_FROM_CURRENT_CORPUS), and the application shard carries no answer, '
  + 'so none can be shown.';

export function answerOf(question) {
  return Object.freeze({
    available: false,
    answer_status: question ? question.answer_status : null,
    official_answer_held: false,
    reason: NO_ANSWER_REASON,
  });
}

/* ---- index: built once per shard load ----------------------------------- */
const TWIN_BASIS =
  'W2 resolved these two rows to the same printed question under its identity '
  + 'gate: one is reproduced by an unattributed compilation, the other is the '
  + 'official UPSC paper. Show them as one question, or say they are the same; '
  + 'never as two separate questions.';

function twinKey(q) {
  return `${paperFamilyOf(q)}|${q.year}|${q.number}`;
}

export function indexQuestions(shard) {
  const rows = shard && Array.isArray(shard.questions) ? shard.questions : [];

  const occurrences = new Map();
  for (const q of rows) {
    if (q && isCanonicalPyqId(q.id)) occurrences.set(q.id, (occurrences.get(q.id) || 0) + 1);
  }
  const duplicates = [...occurrences].filter(([, n]) => n > 1).map(([id]) => id);
  const excluded = new Set(duplicates);

  const byId = new Map();
  for (const q of rows) {
    if (q && isCanonicalPyqId(q.id) && !excluded.has(q.id)) byId.set(q.id, q);
  }

  const officialByKey = new Map();
  for (const q of byId.values()) {
    if (q.ns !== 'PYQ:UPSC' || q.number == null) continue;
    const key = twinKey(q);
    officialByKey.set(key, (officialByKey.get(key) || []).concat(q.id));
  }

  const claimsOn = new Map();
  const ambiguous = [];
  const unmatched = [];
  for (const q of byId.values()) {
    if (q.ns !== 'PYQ:SRC' || q.number_status !== 'RESOLVED' || q.number == null) continue;
    const candidates = officialByKey.get(twinKey(q)) || [];
    if (candidates.length === 0) { unmatched.push(q.id); continue; }
    if (candidates.length > 1) { ambiguous.push(q.id); continue; }
    claimsOn.set(candidates[0], (claimsOn.get(candidates[0]) || []).concat(q.id));
  }

  const officialTwin = new Map();
  const compilationTwin = new Map();
  for (const [official, compilations] of claimsOn) {
    if (compilations.length !== 1) { ambiguous.push(...compilations); continue; }
    officialTwin.set(compilations[0], official);
    compilationTwin.set(official, compilations[0]);
  }

  return Object.freeze({
    byId, officialTwin, compilationTwin,
    duplicates: Object.freeze(duplicates),
    ambiguous: Object.freeze(ambiguous),
    unmatched: Object.freeze(unmatched),
    count: byId.size,
  });
}

/* ---- getPYQ ------------------------------------------------------------- */
export function getPYQ(index, id) {
  if (!index || !index.byId || !isCanonicalPyqId(id)) return null;
  const q = index.byId.get(id);
  if (!q) return null;
  const authority = authorityOf(q);
  if (!authority) return null;
  const official = index.officialTwin.get(id) || null;
  const compilation = index.compilationTwin.get(id) || null;

  return Object.freeze({
    id: q.id,
    namespace: q.ns,
    year: q.year,
    paper: Object.freeze({ as_recorded: q.paper, family: paperFamilyOf(q) }),
    set: q.set,
    number: q.number,
    number_status: q.number_status,
    source_number: q.source_number,
    stem: q.stem,
    options: Object.freeze(Object.assign({}, q.options)),
    lifecycle: Object.freeze({
      status: q.status,
      trust_level: q.trust_level,
      structural_defects: q.defects,
    }),
    authority,
    answer: answerOf(q),
    permissions: Object.freeze({
      permitted: Object.freeze([...(q.permitted || [])]),
      blocked: Object.freeze([...(q.blocked || [])]),
    }),
    study_concept: q.study_concept,
    twin: Object.freeze({
      official,
      compilation,
      basis: official || compilation ? TWIN_BASIS : null,
    }),
    owner: 'W2-pyq',
  });
}
