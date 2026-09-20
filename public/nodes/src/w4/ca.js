/* =========================================================================
   w4/ca.js — W4's current-affairs selector for the application.
   Built in M010.2; handed off to W1 in M010.3.

   OWNER: W4-current-affairs. An additive module in the pattern of W2's
   w2/pyq.js and W3's w3/revision.js. It imports nothing. It is pure: no DOM,
   no network, no browser storage, no store and no clock. The caller passes the
   CA shard (app/read-model/app-ca.json) and, for the learner panels, the
   learner record W1's domain returns - so the same inputs always give the same
   view, W4's tests execute it exactly as the browser would, and it has no way
   to write.

   WHERE IT IS USED
   W1 imports it in app/src/pages/ca.js (every current-affairs view model) and
   app/src/pages/revision.js (the learner's current-affairs reminders). What W1
   must render, and what is still open, is published and measured in
   canonical/current-affairs/app/ca-ui-adapter-contract.json.

   PROVENANCE IS NOT VERIFICATION
   `source` says who published the material and where it appears: provider,
   source kind, tier, document title, PDF pages. `verification` says whether it
   may be relied on: status, usable as fact, corroboration, review. Neither
   panel carries the other's fields, and a tier is never shown as a verdict. An
   official government publication can be unverified, and in this corpus every
   current-affairs item is Tier 4 and unverified.

   TWO STATEMENTS ABOUT REVISION, FROM TWO OWNERS
   W3's revision engine schedules nothing for current-affairs items; its state
   for them is NOT_ELIGIBLE. A learner may still set a reminder, which W2's
   assessment contract admits as the learner's own request. The two are never
   merged: `engine` is attributed to the engine, the reminder is labelled as
   the learner's, and no reminder label borrows the engine's vocabulary.

   NOTHING HERE CHANGES CA DATA
   Views are frozen copies. The shard passed in is cloned, never frozen or
   edited. Learner state is read from the record the caller supplies and is
   changed only through W1's domain layer, never here.

   FAIL CLOSED
   A malformed id, an unknown id, a duplicated id, an unknown tier or a
   malformed concept or event id yields null or exclusion. Nothing is guessed.
   ========================================================================= */

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

export const W4_CA_ADAPTER = Object.freeze({
  version: '1.1.0',
  owner: 'W4-current-affairs',
  contract: 'canonical/current-affairs/app/ca-ui-adapter-contract.json',
  reads: 'app/read-model/app-ca.json, passed in by the caller',
});

/* A CA learning item is addressed by the id of the existing concept edge:
   EDGE:<sha1 of source|relationship|target>. No other id is a CA item. */
export const CA_ITEM_REF_PATTERN = /^EDGE:[0-9a-f]{40}$/;

export function isCaItemRef(id) {
  return typeof id === 'string' && CA_ITEM_REF_PATTERN.test(id);
}

/* ---- provenance vocabulary: who published it, never whether it is true -- */
export const SOURCE_KIND_BY_TIER = Object.freeze({
  1: 'Official government publication',
  2: 'Institutional publication',
  3: 'News organisation',
  4: 'Coaching or commentary compilation',
});

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

/* ISO day, month or year to words. Anything else is returned as given. */
export function formatDate(value) {
  const s = String(value == null ? '' : value);
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) {
    return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  }
  m = /^(\d{4})-(\d{2})$/.exec(s);
  if (m && Number(m[2]) >= 1 && Number(m[2]) <= 12) return `${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  return s || null;
}

const uniqueDates = values => [...new Set(values.map(v => formatDate(v)).filter(Boolean))].join(', ');

/* ---- document titles: shortened for display by REMOVALS ONLY ------------
   Each rule removes text and none rewrites it, so the displayed title is
   always a prefix of the title W4 records, and the full title stays in
   `document.title`. Measured over the 30 documents: ' | ' separates the
   document's own name from the download site's name in 8 titles, and
   ' PDF Download' is the site's page chrome at the end of 25. */
export const TITLE_DISPLAY_RULES = deepFreeze([
  { id: 'SITE_NAME_AFTER_SEPARATOR', text: ' | ', removes: 'the separator and everything after it' },
  { id: 'PDF_DOWNLOAD_SUFFIX', text: ' PDF Download', removes: 'this text at the end' },
  { id: 'UPSC_SUFFIX', text: ' - UPSC', removes: 'this text at the end' },
]);

export function displayTitle(title) {
  if (typeof title !== 'string' || !title) return deepFreeze({ display: null, rules_applied: [] });
  let t = title;
  const applied = [];
  const cut = t.indexOf(' | ');
  if (cut > 0) { t = t.slice(0, cut); applied.push('SITE_NAME_AFTER_SEPARATOR'); }
  for (const [id, suffix] of [['PDF_DOWNLOAD_SUFFIX', ' PDF Download'], ['UPSC_SUFFIX', ' - UPSC']]) {
    if (t.length > suffix.length && t.endsWith(suffix)) { t = t.slice(0, -suffix.length); applied.push(id); }
  }
  // a title no rule touched is shown exactly as recorded; one a rule would empty is too
  t = applied.length ? t.trimEnd() : title;
  return deepFreeze(t ? { display: t, rules_applied: applied } : { display: title, rules_applied: [] });
}

const TITLE_BASIS = Object.freeze({
  PDF_EMBEDDED_TITLE: 'the title embedded in the PDF, which matches the name the file was saved under',
  FILE_NAME: 'the name the file was saved under; the PDF embeds no matching title of its own',
});

/* ---- index ---------------------------------------------------------------- */
function isValidItem(it) {
  return !!it && isCaItemRef(it.id)
    && typeof it.concept_id === 'string' && it.concept_id.startsWith('CON:')
    && typeof it.event_id === 'string' && it.event_id.startsWith('EVT:')
    && Object.prototype.hasOwnProperty.call(SOURCE_KIND_BY_TIER, it.authority_tier)
    && typeof it.title === 'string' && it.title.length > 0
    && Array.isArray(it.claims);
}

export function indexCA(shard) {
  const rows = shard && Array.isArray(shard.items) ? shard.items : [];
  const seen = new Map();
  for (const it of rows) {
    if (it && isCaItemRef(it.id)) seen.set(it.id, (seen.get(it.id) || 0) + 1);
  }
  const duplicates = [...seen].filter(([, n]) => n > 1).map(([id]) => id);
  const duplicated = new Set(duplicates);
  const byId = new Map();
  const invalid = [];
  for (const it of rows) {
    if (!isValidItem(it)) {
      invalid.push(it && typeof it.id === 'string' ? it.id : null);
      continue;
    }
    if (duplicated.has(it.id)) continue;
    // a frozen COPY: the caller's shard is never frozen and never edited
    byId.set(it.id, deepFreeze(JSON.parse(JSON.stringify(it))));
  }
  return Object.freeze({
    byId,
    count: byId.size,
    duplicates: Object.freeze(duplicates),
    invalid: Object.freeze(invalid),
  });
}

/* ---- verification: usable as fact only on ACTIVE claims W4 marks usable -- */
const isUsable = it => it.usable_as_fact === true && it.claims.length > 0
  && it.claims.every(c => c.usable_as_fact === true && c.status === 'ACTIVE');

const CORROBORATION_LINE = Object.freeze({
  SINGLE_SOURCE: 'One source states this; nothing else corroborates it.',
  SINGLE_PROVIDER_REPEATED: 'Repeated by one provider; repetition is not corroboration.',
  MULTI_PROVIDER: 'Stated independently by more than one provider.',
});

function verificationOf(it) {
  const usable = isUsable(it);
  const statuses = [...new Set(it.claims.map(c => c.status).filter(Boolean))].sort();
  const reviewed = it.claims.length > 0 && it.claims.every(c => c.status === 'ACTIVE');
  const lines = [];
  if (!it.claims.length) lines.push('There are no extracted claims here; the summary is the whole record.');
  lines.push(usable ? 'Usable as fact.' : 'Not usable as fact.');
  lines.push(CORROBORATION_LINE[it.corroboration] || 'Corroboration is not recorded for this item.');
  lines.push(reviewed ? 'Approved by a reviewer against an official source.' : 'Not approved by a reviewer.');
  lines.push('No platform check exists: there is no answer authority to check against.');
  return {
    heading: 'Verification',
    headline: usable ? 'Verified and usable as fact' : 'Not verified',
    status: statuses.length === 1 ? statuses[0] : null,
    claim_statuses: statuses,
    usable_as_fact: usable,
    corroboration: it.corroboration || null,
    reviewed_by_person: reviewed,
    platform_assessment: 'UNAVAILABLE',
    lines,
    note: 'Verification comes only from review against an official source - not from who '
      + 'published an item, and not from how often it is repeated.',
  };
}

/* ---- provenance ----------------------------------------------------------- */
function sourceOf(it) {
  const indexes = Array.isArray(it.pages) ? it.pages.filter(n => Number.isInteger(n) && n >= 0) : [];
  const pdf = indexes.map(n => n + 1);
  const title = typeof it.document_title === 'string' && it.document_title ? it.document_title : null;
  const shown = displayTitle(title);
  const titleSource = Object.prototype.hasOwnProperty.call(TITLE_BASIS, it.document_title_source)
    ? it.document_title_source : null;
  return {
    heading: 'Where it comes from',
    provider: it.provider || null,
    source_kind: SOURCE_KIND_BY_TIER[it.authority_tier],
    tier: it.authority_tier,
    tier_label: `Tier ${it.authority_tier}`,
    document: {
      title,
      display: shown.display || `${it.provider || 'Source'} document (title not carried in this application build)`,
      display_rules_applied: shown.rules_applied,
      title_source: titleSource,
      title_basis: titleSource ? TITLE_BASIS[titleSource] : (title ? 'the title W4 records for this document' : null),
      file_name: typeof it.document_file_name === 'string' && it.document_file_name ? it.document_file_name : null,
      id: it.source_document || null,
    },
    pages: {
      page_indexes: indexes,
      pdf_pages: pdf,
      display: pdf.length ? `PDF page${pdf.length > 1 ? 's' : ''} ${pdf.join(', ')}` : 'No page recorded for this item',
    },
    note: 'Who published this material and where it appears. A tier describes the publisher, not the content.',
  };
}

/* ---- event: three date axes, never merged ---------------------------------- */
function eventOf(it) {
  const reported = Array.isArray(it.observed_at) ? it.observed_at : [];
  const stated = Array.isArray(it.content_dates) ? it.content_dates : [];
  const precision = it.date_precision || null;
  const day = typeof it.occurred_at === 'string' && it.occurred_at ? it.occurred_at : null;
  let label;
  if (day) label = 'When it happened, as the source states it';
  else if (precision === 'MONTH') label = 'The source dates this to a month, not a day';
  else label = 'The event date is not carried in this application build';
  return {
    heading: 'The event',
    title: it.title,
    summary: it.summary || null,
    content_state: it.content_state || null,
    content_note: it.content_note || null,
    reported: {
      values: reported,
      display: reported.length ? uniqueDates(reported) : 'Not stated',
      label: 'When the source reported it',
    },
    occurred: {
      value: day,
      precision,
      display: day ? formatDate(day) : null,
      basis: typeof it.date_basis === 'string' ? it.date_basis : null,
      label,
    },
    stated_in_text: {
      values: stated,
      display: stated.length ? uniqueDates(stated.map(d => d && d.value)) : 'None stated',
      label: 'Dates the text itself mentions',
    },
    axes_note: it.date_axes_note || null,
  };
}

/* ---- concept link ------------------------------------------------------------ */
function conceptOf(it) {
  const wp = it.why_present || {};
  const status = it.linkage_status || null;
  const reviewed = it.linkage_human_reviewed === true;
  let label;
  if (status === 'DRAFT') label = 'Draft link';
  else if (status === 'ACTIVE') label = 'Established link';
  else label = `Link status ${status}`;
  return {
    heading: 'Linked concept',
    id: it.concept_id,
    name: it.concept_name || null,
    link: {
      status,
      reviewed_by_person: reviewed,
      label,
      description: status === 'DRAFT'
        ? 'W4 derived this link from the source text. No person has reviewed it, so it is not an established relationship.'
        : (reviewed ? 'Reviewed by a person.' : 'Not reviewed by a person.'),
      explanation: wp.explanation || null,
      created_by_similarity: wp.created_by_similarity === true,
    },
  };
}

/* ---- the CA item ------------------------------------------------------------- */
export function getCAItem(index, id) {
  if (!index || !(index.byId instanceof Map) || !isCaItemRef(id)) return null;
  const it = index.byId.get(id);
  if (!it) return null;
  return deepFreeze({
    id: it.id,
    owner: 'W4-current-affairs',
    title: it.title,
    identity: {
      item_ref: it.id,
      edge_id: (it.why_present && it.why_present.authorising_edge) || null,
      concept_id: it.concept_id,
      event_id: it.event_id,
    },
    concept: conceptOf(it),
    event: eventOf(it),
    source: sourceOf(it),
    verification: verificationOf(it),
    claims: it.claims.map(c => ({
      statement: c.statement,
      banner: c.banner,
      tier: c.tier,
      source_kind: SOURCE_KIND_BY_TIER[c.tier] || null,
      status: c.status,
      usable_as_fact: c.usable_as_fact === true,
      corroboration: c.corroboration || null,
    })),
  });
}

/* ---- the CA index ------------------------------------------------------------ */
export function listCA(index, filters) {
  if (!index || !(index.byId instanceof Map)) return null;
  const f = filters || {};
  const all = [...index.byId.values()];
  const norm = s => String(s || '').toLowerCase();
  let rows = all;
  if (f.concept) rows = rows.filter(i => i.concept_id === f.concept);
  if (f.provider) rows = rows.filter(i => i.provider === f.provider);
  if (f.text) {
    const t = norm(f.text).trim();
    rows = rows.filter(i => norm(`${i.title} ${i.summary || ''}`).includes(t));
  }
  const perPage = Number.isInteger(f.perPage) && f.perPage > 0 ? f.perPage : 25;
  const pages = Math.max(1, Math.ceil(rows.length / perPage));
  const page = Math.min(pages, Math.max(1, Number.parseInt(f.page, 10) || 1));
  const shown = rows.slice((page - 1) * perPage, page * perPage);

  const tiers = [...new Set(all.map(i => i.authority_tier))].sort();
  const usable = all.filter(isUsable).length;
  const providers = [...new Set(all.map(i => i.provider).filter(Boolean))].sort();
  const concepts = [...new Map(all.map(i => [i.concept_id, i.concept_name || i.concept_id]))]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const tierText = tiers.length === 1
    ? `All are Tier ${tiers[0]} (${SOURCE_KIND_BY_TIER[tiers[0]].toLowerCase()}).`
    : `Tiers present: ${tiers.join(', ')}.`;

  return deepFreeze({
    total: rows.length,
    page,
    pages,
    per_page: perPage,
    rows: shown.map(i => ({
      id: i.id,
      title: i.title,
      concept: { id: i.concept_id, name: i.concept_name || null },
      provider: i.provider || null,
      source_kind: SOURCE_KIND_BY_TIER[i.authority_tier],
      tier: i.authority_tier,
      verification: isUsable(i) ? 'Verified and usable as fact' : 'Not verified',
      link: i.linkage_status === 'DRAFT' ? 'Draft link' : (i.linkage_status || null),
      reported: Array.isArray(i.observed_at) && i.observed_at.length ? uniqueDates(i.observed_at) : 'Not stated',
    })),
    summary: {
      items: all.length,
      providers,
      concepts,
      tiers,
      usable_as_fact: usable,
      draft_links: all.filter(i => i.linkage_status === 'DRAFT').length,
      lede: `${all.length} learning items from ${providers.length} providers, linked to `
        + `${concepts.length} concepts. ${tierText} `
        + (usable ? `${usable} are usable as fact.` : 'No item is usable as fact.'),
      tier1_note: tiers.includes(1) ? null
        : 'Official (Tier 1) current-affairs material is held by W4 but is not reachable from any concept, '
          + 'so none appears here. It has not been downgraded or hidden; there is no concept link through which to show it.',
    },
  });
}

/* ---- learner state: read-only view of the record W1's domain returns -------
   The reminder vocabulary is the learner's own. It deliberately borrows none of
   the engine's words ("revision target", "due", "needs revision", "scheduled"),
   because the engine's state for a current-affairs item is NOT_ELIGIBLE and a
   reminder label that sounded like an engine state would contradict it. */
const REVISION_LABEL = Object.freeze({
  NOT_SET: 'No reminder set',
  NEEDED: 'Your reminder: revise this',
  COMPLETE: 'Your reminder: done',
  UNRESOLVED: 'Your reminder: unresolved',
});

export const REVISION_MARKS = deepFreeze([
  { value: 'NEEDED', label: 'Remind me to revise' },
  { value: 'COMPLETE', label: 'Mark done' },
  { value: 'UNRESOLVED', label: 'Mark unresolved' },
]);

const revisionStateOf = rev => (rev && Object.prototype.hasOwnProperty.call(REVISION_LABEL, rev.state)
  ? rev.state : 'NOT_SET');

export function learnerView(record) {
  const r = record || {};
  const exposure = r.exposure || {};
  const response = r.response || {};
  const revision = r.revision || {};
  const state = revisionStateOf(revision);
  return deepFreeze({
    heading: 'Your record',
    opened: {
      count: Number.isInteger(exposure.count) ? exposure.count : 0,
      first_seen: exposure.first_seen || null,
      last_seen: exposure.last_seen || null,
    },
    notes: {
      text: typeof response.text === 'string' ? response.text : '',
      saved_at: response.submitted_at || null,
    },
    confidence: (r.confidence && r.confidence.value) || null,
    self_assessment: (r.self_assessment && r.self_assessment.value) || null,
    revision: { state, label: REVISION_LABEL[state], set_at: revision.declared_at || null },
    platform_assessment: 'UNAVAILABLE',
    note: 'This describes your own activity on this device. It changes nothing about the item or its source.',
  });
}

/* ---- revision status and action -----------------------------------------------
   `item` is the application index entry (store.item(id)). `engineView` is W3's
   revisionItem view for it - W1's domain.signalOf returns exactly that - which
   carries the state and its published meaning. Without one, an item the
   application marks revision_eligible false reads NOT_ELIGIBLE and no meaning
   is supplied. The action is carried out by W1's domain.setRevisionState,
   never by this module. */
const ENGINE_LABEL = Object.freeze({
  NOT_ELIGIBLE: 'Revision engine: not a revision target',
});

function engineOf(engineState, engineView) {
  let label;
  if (engineState === null) label = 'Revision engine: no state supplied';
  else label = ENGINE_LABEL[engineState] || `Revision engine: ${String(engineState).replace(/_/g, ' ').toLowerCase()}`;
  return {
    attribution: 'Revision engine',
    state: engineState,
    label,
    meaning: engineView && typeof engineView.state_meaning === 'string' ? engineView.state_meaning : null,
    schedules_this_item: engineState !== null && engineState !== 'NOT_ELIGIBLE',
  };
}

export function revisionActionFor(item, record, engineView) {
  if (!item || !isCaItemRef(item.id)) return null;
  const revision = (record && record.revision) || {};
  const current = revisionStateOf(revision);
  let engineState = null;
  if (engineView && typeof engineView.state === 'string') engineState = engineView.state;
  else if (item.revision_eligible === false) engineState = 'NOT_ELIGIBLE';
  const engine = engineOf(engineState, engineView);
  return deepFreeze({
    item_id: item.id,
    current,
    current_label: REVISION_LABEL[current],
    set_at: revision.declared_at || null,
    marks: REVISION_MARKS.map(m => ({ value: m.value, label: m.label, selected: m.value === current })),
    setter: 'domain.setRevisionState(item, value)',
    engine,
    engine_state: engineState,
    scheduled_by_revision_engine: engine.schedules_this_item,
    eligibility_basis: item.eligibility_basis || null,
    note: engine.schedules_this_item
      ? 'The revision engine schedules this item; a reminder records your own request alongside it.'
      : 'The revision engine schedules no revision for current-affairs items. A reminder is yours alone: '
        + 'it is not a schedule, and it changes nothing about the item or its source.',
  });
}

/* The learner's own reminders across the index. `recordFor(id)` is supplied by
   the caller (W1: id => domain.stateOf(store.item(id))). Ordered by when each
   reminder was set, and by nothing that judges the item. */
export function listRevisionMarks(index, recordFor) {
  if (!index || !(index.byId instanceof Map) || typeof recordFor !== 'function') return null;
  const rows = [];
  for (const it of index.byId.values()) {
    const r = recordFor(it.id);
    const state = revisionStateOf(r && r.revision);
    if (state === 'NOT_SET') continue;
    rows.push({
      id: it.id,
      title: it.title,
      concept: { id: it.concept_id, name: it.concept_name || null },
      state,
      label: REVISION_LABEL[state],
      set_at: (r.revision && r.revision.declared_at) || null,
    });
  }
  rows.sort((a, b) => String(b.set_at || '').localeCompare(String(a.set_at || '')) || a.id.localeCompare(b.id));
  return deepFreeze({
    rows,
    count: rows.length,
    note: 'Your own reminders, newest first. The order says when you set them, not anything about the items.',
  });
}
