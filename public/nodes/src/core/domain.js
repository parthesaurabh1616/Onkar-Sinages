/* =========================================================================
   domain.js — the application's only door into learner state, and its one
   route to revision.

   Learner state is the frozen W1 learner contract (app/learner.js), loaded
   unchanged as a classic script. Other windows' suites execute that file.

   REVISION IS W3'S, AND ONLY W3'S (M010.3)
   Every revision state, priority, component, reason, recommended action,
   needs-revision flag and declaration summary the application shows comes
   from W3's module, app/src/w3/revision.js, run over the learner's record and
   W3's published spec. This file passes W3 the spec, the item, the record and
   the time, and adds nothing.

   THE WRITE GATE (M010.4 - safe by construction)
   Answers CONF:w1-w2:declaration-setter-accepts-any-item-kind (W1-GATE-1/2).
   Every learner write - exposure, response, confidence, reveal, declaration,
   revision request - resolves the item against the PUBLISHED index before it
   writes anything:
     * an id that is not an application item id is refused   UNKNOWN_ID
     * a well-formed id the read model does not publish        UNPUBLISHED_ID
     * an id published under more than one index               AMBIGUOUS_ID
     * a caller-supplied kind that differs from the published   WRONG_KIND
   and then takes the declaration class from the PUBLISHED kind, never from
   the object passed in. A refused call writes nothing.

   THE REFERENT (M010.6)
   Answers CONF:w1-w2:gate-accepts-caller-supplied-referent. A recall
   self-assessment compares the learner's recall with a source passage, and
   that passage is the one the read model publishes for the item, in its own
   concept file. reveal() accepts a passage only when it is exactly that
   published passage: a passage the caller supplies establishes nothing, and
   an item whose publisher gives none - every current-affairs item, every past
   question, an item whose concept file has not been read - has nothing to
   reveal and takes no self-assessment, whatever its record says.

   THE ROLL-UPS (M010.6)
   Every count a page shows - overview(), activity(), declarationTallies() and
   the declaration state ui/parts.js reads - takes a declaration only in the
   field the item's published kind registers, only with a value from that
   field's vocabulary, and a self-assessment only on an item that publishes a
   passage. A foreign field or a value outside the vocabulary counts nowhere.

   Reads (signalOf, engineResult, revisionQueue) are not gated: they write
   nothing, and W3's view refuses a record it cannot read.
   ========================================================================= */
import { store } from './store.js';
import { revisionItem, revisionQueue as w3RevisionQueue, evaluate as w3Evaluate, W3_REVISION }
  from '../w3/revision.js';

export const REVISION_MODULE = W3_REVISION;

function need(name, fn) {
  if (typeof fn !== 'function') throw new Error(`domain layer missing ${name}`);
  return fn;
}

const now = () => new Date().toISOString();

/* ---------------------------------------------------------------- published items */

/* the id grammars of the items the application publishes: study items and
   W4's current-affairs learning items. Nothing else is a learner item. */
const ITEM_ID = /^(?:PRACTICE:(?:recall|pyq):[A-Za-z0-9:_.\-]+|EDGE:[0-9a-f]{40})$/;

export const REFUSAL = Object.freeze({
  UNKNOWN_ID: 'UNKNOWN_ID',
  UNPUBLISHED_ID: 'UNPUBLISHED_ID',
  AMBIGUOUS_ID: 'AMBIGUOUS_ID',
  WRONG_KIND: 'WRONG_KIND',
});

function refuse(code, reason) {
  return { ok: false, code, reason };
}

/* Resolve the item a caller names to the one entry the read model publishes
   for it. Returns { ok, published } or a refusal with its code. */
export function resolvePublished(item) {
  const id = item && typeof item === 'object' ? item.id : item;
  if (typeof id !== 'string' || !ITEM_ID.test(id)) {
    return refuse(REFUSAL.UNKNOWN_ID, 'This is not an item the application publishes, so nothing can be recorded for it.');
  }
  const shell = store.shell;
  const inStudy = !!(shell && Object.prototype.hasOwnProperty.call(shell.items, id));
  const inCa = !!(shell && Object.prototype.hasOwnProperty.call(shell.ca_items, id));
  if (inStudy && inCa) {
    return refuse(REFUSAL.AMBIGUOUS_ID, 'This id is published more than once, so the item cannot be identified and nothing is recorded.');
  }
  if (!inStudy && !inCa) {
    return refuse(REFUSAL.UNPUBLISHED_ID, 'This item is not published in this build, so nothing can be recorded for it.');
  }
  const published = inStudy ? shell.items[id] : shell.ca_items[id];
  if (item && typeof item === 'object' && item.kind !== undefined && item.kind !== published.kind) {
    return refuse(REFUSAL.WRONG_KIND, 'The kind given for this item is not the kind the read model publishes, so nothing is recorded.');
  }
  return { ok: true, published };
}

/* a read names an item by its id alone: whatever kind a caller attaches, what
   is read and counted is decided by the published entry */
const byIdOnly = item => (item && typeof item === 'object' ? { id: item.id } : item);

export function stateOf(item) {
  return need('learnerState', learnerState)(item.id);
}

/* the declaration class of an item is its PUBLISHED kind's class */
export function classFor(item) {
  const classes = (store.shell && store.shell.declaration_classes) || {};
  const r = resolvePublished(item);
  return r.ok ? classes[r.published.kind] || null : null;
}

/* ---------------------------------------------------------------- referent */

const REFERENT_FIELDS = ['statement', 'evidence', 'document_id', 'block_id', 'printed_page'];

/* The source passage the read model publishes for an item - its concept file's
   practice entry, read through store.concept() - or null. Only a study item of
   a kind whose declaration has a checkable referent can have one. */
export function referentOf(item) {
  const r = resolvePublished(byIdOnly(item));
  if (!r.ok || r.published.surface !== 'STUDY') return null;
  const cls = classFor(r.published);
  if (!cls || !cls.has_checkable_referent) return null;
  const entry = store.practiceEntry(r.published.id);
  if (!entry || entry.concept !== r.published.concept) return null;
  const passage = entry.practice.reveal;
  return passage && passage.statement && passage.evidence ? passage : null;
}

const samePassage = (offered, published) => !!offered && typeof offered === 'object'
  && REFERENT_FIELDS.every(k => (offered[k] ?? null) === (published[k] ?? null));

/* ---------------------------------------------------------------- declarations, as counted */

/* The declaration an item carries, as every roll-up may count it: in the field
   its published kind registers, with a value from that field's vocabulary, and
   - for a self-assessment - on an item that publishes a passage. Otherwise null. */
export function declarationOf(item, record) {
  const r = resolvePublished(byIdOnly(item));
  if (!r.ok) return null;
  const cls = classFor(r.published);
  if (!cls) return null;
  if (cls.has_checkable_referent && r.published.surface !== 'STUDY') return null;
  const rec = record || learnerState(r.published.id);
  const entry = rec ? rec[cls.field] : null;
  const value = entry ? entry.value : null;
  if (!value || !cls.values.includes(value)) return null;
  return { field: cls.field, value, declared_at: entry.declared_at || null };
}

/* declarations per vocabulary value, each counted only as declarationOf() admits it */
export function declarationTallies() {
  const out = { self_assessment: {}, self_report: {} };
  for (const item of allItems()) {
    const d = declarationOf(item);
    if (!d) continue;
    const table = out[d.field] || (out[d.field] = {});
    table[d.value] = (table[d.value] || 0) + 1;
  }
  return out;
}

/* ---------------------------------------------------------------- revision (W3) */

/* W3's view of one item, evaluated now (or at the time given). A refusal comes
   back as { refused: true, reason } and is rendered as such, never replaced. */
export function signalOf(item, evaluatedAt) {
  return revisionItem(store.spec, item, stateOf(item), evaluatedAt || now());
}

/* W3's engine result for one item: the fields its published fixtures pin. */
export function engineResult(item, evaluatedAt) {
  return w3Evaluate(store.spec, item, stateOf(item), evaluatedAt || now());
}

export function allItems() {
  const s = store.shell;
  return s ? Object.values(s.items).concat(Object.values(s.ca_items)) : [];
}

/* W3's queue over every item the application publishes, in W3's order. */
export function revisionQueue(evaluatedAt) {
  const entries = allItems().map(item => ({ item, record: stateOf(item) }));
  return w3RevisionQueue(store.spec, entries, evaluatedAt || now());
}

/* ---------------------------------------------------------------- learner writes */

/* exposure is recorded once per visit to an item, not on every re-render */
const exposedThisVisit = new Set();
export function recordExposure(item, visitKey) {
  const r = resolvePublished(item);
  if (!r.ok) return false;
  const key = r.published.id + '|' + visitKey;
  if (exposedThisVisit.has(key)) return false;
  exposedThisVisit.add(key);
  markExposed(r.published.id);
  return true;
}

export function saveResponse(item, text) {
  const r = resolvePublished(item);
  if (!r.ok) return r;
  setResponse(r.published.id, String(text || ''));
  return { ok: true };
}

export function declareConfidence(item, value) {
  const r = resolvePublished(item);
  if (!r.ok) return r;
  if (!['LOW', 'MEDIUM', 'HIGH'].includes(value)) {
    return { ok: false, reason: `${value} is not a confidence level` };
  }
  const cls = classFor(r.published);
  if (cls && cls.has_checkable_referent && learnerState(r.published.id).revealed) {
    return { ok: false, reason: 'Confidence is declared before the source is revealed. '
                               + 'For this attempt the source has already been shown.' };
  }
  setConfidence(r.published.id, value);
  return { ok: true };
}

/* the passage revealed is the one the read model publishes for the item;
   the object passed in may carry it, but cannot stand in for it */
export function reveal(item) {
  const r = resolvePublished(item);
  if (!r.ok) return r;
  const published = referentOf(r.published);
  if (!published) {
    return { ok: false, reason: 'This item has no source passage to reveal.' };
  }
  if (!samePassage(item && item.reveal, published)) {
    return { ok: false, reason: 'The passage offered is not the one the read model publishes for this item, '
                               + 'so nothing is revealed.' };
  }
  setRevealed(r.published.id);
  return { ok: true };
}

export function declare(item, value) {
  const r = resolvePublished(item);
  if (!r.ok) return r;
  const cls = classFor(r.published);
  if (!cls) {
    return { ok: false, reason: `No declaration is registered for items of kind ${r.published.kind}, `
                               + 'so none can be recorded.' };
  }
  if (!cls.values.includes(value)) {
    return { ok: false, reason: `${value} is not in the vocabulary for this item.` };
  }
  const id = r.published.id;
  if (cls.field === 'self_assessment') {
    if (!referentOf(r.published)) {
      return { ok: false, reason: 'This item has no source passage to compare with, so no self-assessment is recorded.' };
    }
    if (!learnerState(id).revealed) {
      return { ok: false, reason: 'Reveal the source first. A self-assessment compares your '
                                 + 'recall against the passage.' };
    }
    setSelfAssessment(id, value);
  } else if (cls.field === 'self_report') {
    setSelfReport(id, value);
  } else {
    return { ok: false, reason: `Unrecognised declaration field ${cls.field}.` };
  }
  const stored = learnerState(id)[cls.field];
  return stored && stored.value === value
    ? { ok: true }
    : { ok: false, reason: 'The learner store did not accept this declaration.' };
}

/* A revision request on a study item is read by W3's engine. On a current-
   affairs item it is the learner's own reminder: the engine schedules nothing
   for those, and the pages say so. */
export function setRevisionState(item, value) {
  if (!['NEEDED', 'COMPLETE', 'UNRESOLVED'].includes(value)) {
    return { ok: false, reason: `${value} is not a revision state a learner sets` };
  }
  const r = resolvePublished(item);
  if (!r.ok) return r;
  setRevision(r.published.id, value);
  return { ok: true };
}

/* ---------------------------------------------------------------- roll-ups */
export function overview(evaluatedAt) {
  const out = {
    tracked: 0, exposed: 0, responses: 0, confidence: 0,
    self_assessment: 0, self_report: 0,
    revision_needed: 0, revision_complete: 0, revision_unresolved: 0,
    ca_reminders: 0,
    by_surface: { STUDY: { total: 0, exposed: 0 }, CA: { total: 0, exposed: 0 } },
  };
  for (const item of allItems()) {
    const r = learnerState(item.id);
    out.tracked += 1;
    const surf = out.by_surface[item.surface] || (out.by_surface[item.surface] = { total: 0, exposed: 0 });
    surf.total += 1;
    if (r.exposure.state === 'EXPOSED') { out.exposed += 1; surf.exposed += 1; }
    if (r.response.state === 'ATTEMPTED') out.responses += 1;
    if (r.confidence.value) out.confidence += 1;
    const d = declarationOf(item, r);
    if (d && typeof out[d.field] === 'number') out[d.field] += 1;
    const rs = r.revision.state;
    if (item.surface === 'CA') {
      if (rs && rs !== 'NOT_SET') out.ca_reminders += 1;
    } else {
      if (rs === 'NEEDED') out.revision_needed += 1;
      if (rs === 'COMPLETE') out.revision_complete += 1;
      if (rs === 'UNRESOLVED') out.revision_unresolved += 1;
    }
  }
  const q = revisionQueue(evaluatedAt);
  out.revision = q.refused
    ? { refused: true, reason: q.reason }
    : { refused: false, needs_revision: q.needs_revision.length, listed: q.items.length,
        not_eligible: q.not_eligible.length, refusals: q.refusals.length, not_opened: q.not_opened,
        counts_by_state: q.counts_by_state, engine: q.engine, spec_version: q.spec_version };
  out.due_or_uncertain = q.refused ? 0 : q.needs_revision.length;
  return out;
}

/* The learner store keeps the latest value of each declaration with its time,
   not a full history. Activity is read from those timestamps and says so. */
export function activity() {
  const out = [];
  const ids = LStore.ids();
  for (const id of ids) {
    const item = store.item(id);
    if (!item) continue;
    const r = learnerState(id);
    const push = (at, what, value) => { if (at) out.push({ at, what, value, item }); };
    push(r.exposure.first_seen, 'Opened', null);
    if (r.exposure.last_seen && r.exposure.last_seen !== r.exposure.first_seen) {
      push(r.exposure.last_seen, 'Opened again', `${r.exposure.count} opens`);
    }
    push(r.response.submitted_at, 'Response saved', null);
    push(r.confidence.declared_at, 'Confidence declared', r.confidence.value);
    const d = declarationOf(item, r);
    if (d) push(d.declared_at, d.field === 'self_assessment' ? 'Self-assessment declared' : 'Self-report declared', d.value);
    push(r.revision.declared_at, 'Revision state set', r.revision.state);
  }
  out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return out;
}
