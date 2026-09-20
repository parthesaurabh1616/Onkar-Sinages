/* =========================================================================
   w5/pedagogy.js — W5's learning-object views for the application. M010.2.

   OWNER: W5-pedagogy. An additive module in the pattern of w2/pyq.js,
   w3/revision.js and w4/ca.js. It imports nothing, and no W1 file imports it
   until W1 chooses to. The view models are pure: no DOM, no network, no
   browser storage, no store and no clock. The components take W1's own
   element builders as arguments, so they render with W1's escaping and
   content-ownership marking and still import nothing.

   WHAT IT READS
   One field of the concept shard W1's store already loads:
   pedagogy.learner_facing. W1 copies that list from W5's render path, and it
   holds authorised objects only. No other key of the shard is read, and no
   other file is fetched.

   WHAT A LEARNER NEVER SEES
   A withheld object leaves no trace: not its title, a teaser, a quotation, a
   summary, a placeholder, a coming-soon label, a count or a notice. This
   module cannot show one because it cannot see one. It reads nothing but
   learner_facing, copies nothing but a fixed list of fields, and admits only
   a record that is ACTIVE with authority NONE. A concept whose methods are
   all withheld renders exactly as a concept with none. Any other key a shard
   carries - including the withheld count older shards held - is ignored by
   construction, not by care. Lifecycle fields are not copied either: only
   ACTIVE objects exist here, and a status badge would imply other statuses.

   WHAT A LEARNING OBJECT IS NOT
   Not a recall item and not a PYQ reading item. W2 ruled learning objects
   NON_DECLARABLE_AT_THIS_STAGE, so there is no confidence to declare, no
   self-assessment, no self-report, nothing graded and no answer. The source
   excerpt shows where a method came from; it opens on request, with nothing
   asked before and nothing after. A learning object is not a revision target:
   W5 registers none with W3's engine.

   FAIL CLOSED
   A malformed id, a type that disagrees with its id, a status other than
   ACTIVE, any authority but NONE, a missing title or method, a source that is
   not Tier 4, an undeclared origin, a malformed page or line, or two
   differing copies of one id yields null or exclusion. Nothing is guessed.
   ========================================================================= */

function deepFreeze(o) {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

const nonEmpty = v => typeof v === 'string' && v.trim().length > 0;
const plain = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
const byString = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const positiveInt = v => Number.isInteger(v) && v > 0;

export const W5_PEDAGOGY_UI = deepFreeze({
  version: '1.0.0',
  owner: 'W5-pedagogy',
  contract: 'canonical/pedagogy/contracts/pedagogy-ui-contract.json',
  reads: 'pedagogy.learner_facing of a concept shard the caller already holds; no other key and no file',
  declaration_ruling: 'RULING:w2:m010.1:pedagogy-declaration',
});

export const PED_ID_PATTERN = /^PED:(FRAMEWORK|LENS|APPROACH|MNEMONIC|REVISION):[a-z0-9][a-z0-9-]*$/;
export const CON_ID_PATTERN = /^CON:[a-z0-9][a-z0-9-]*$/;

export function isLearningObjectId(id) {
  return typeof id === 'string' && PED_ID_PATTERN.test(id);
}

export function isConceptId(id) {
  return typeof id === 'string' && CON_ID_PATTERN.test(id);
}

const TYPES = deepFreeze({
  THINKING_FRAMEWORK: { token: 'FRAMEWORK', label: 'Thinking framework' },
  PRELIMS_LENS: { token: 'LENS', label: 'Prelims lens' },
  QUESTION_APPROACH: { token: 'APPROACH', label: 'Question approach' },
  REVISION_METHOD: { token: 'REVISION', label: 'Revision method' },
  MEMORY_DEVICE: { token: 'MNEMONIC', label: 'Memory device' },
});

export const TYPE_LABELS = deepFreeze(
  Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v.label])));

/* the only text fields a learning object carries into a view */
const FIELDS = Object.freeze(['id', 'type', 'name', 'purpose', 'content', 'how_to_use', 'provider',
  'source_document_title', 'source_tier', 'source_stated', 'source_states', 'model_adds']);

/* A page is a positive integer or a list of them: W5 publishes a list when a
   quotation spans pages, already converted from a zero-based PDF index. */
function pagesOf(v) {
  const list = Array.isArray(v) ? v : [v];
  if (!list.length || !list.every(positiveInt)) return null;
  return [...new Set(list)].sort((a, b) => a - b);
}

/* Records this module has admitted. Membership lets a view built from an
   admitted record admit it again without carrying lifecycle fields; nothing
   outside the module can add to it. */
const ADMITTED = new WeakSet();

/* ---- admission: the single door every view goes through ----------------- */
export function admit(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
  if (ADMITTED.has(record)) return record;
  if (!isLearningObjectId(record.id)) return null;
  const type = TYPES[record.type];
  if (!type || record.id.split(':')[1] !== type.token) return null;
  if (record.status !== 'ACTIVE' || record.authority !== 'NONE') return null;
  if (!nonEmpty(record.name) || !nonEmpty(record.content)) return null;
  if (record.source_tier !== 4) return null;
  if (record.source_stated !== true && record.source_stated !== false) return null;
  const pages = record.page == null ? null : pagesOf(record.page);
  if (record.page != null && !pages) return null;
  if (record.line != null && !positiveInt(record.line)) return null;
  const out = {};
  for (const f of FIELDS) out[f] = plain(record[f]);
  out.pages = pages;
  out.line = record.line == null ? null : record.line;
  out.excerpts = Array.isArray(record.excerpts) ? record.excerpts.filter(nonEmpty).map(String) : [];
  const admitted = deepFreeze(out);
  ADMITTED.add(admitted);
  return admitted;
}

function locatorText(o) {
  if (o.pages && o.pages.length === 1) return `page ${o.pages[0]}`;
  if (o.pages && o.pages.length > 1) {
    const run = o.pages.every((p, i) => i === 0 || p === o.pages[i - 1] + 1);
    return run ? `pages ${o.pages[0]}–${o.pages[o.pages.length - 1]}` : `pages ${o.pages.join(', ')}`;
  }
  if (o.line != null) return `line ${o.line}`;
  return null;
}

function originOf(o) {
  return o.source_stated
    ? { source_stated: true, label: 'Stated in the source', note: null }
    : { source_stated: false, label: 'Derived from the source',
        note: 'The source does not state this method. It was derived from the source, so it is not attributed to the provider.' };
}

const DECLARATION = deepFreeze({
  available: false, recordable: false, field: null, values: [],
  basis: 'W2 ruled learning objects non-declarable at this stage (RULING:w2:m010.1:pedagogy-declaration). '
       + 'A method is read, not declared against: nothing is asked of the learner and nothing is recorded.',
});

const REVISION = deepFreeze({
  available: false,
  basis: 'A learning object is not a revision target. W5 registers none with W3’s revision engine, '
       + 'so there is no revision state to open for it.',
});

/* ---- availability: what an admitted object supports --------------------- */
export function availability(record) {
  const o = admit(record);
  if (!o) return null;
  return deepFreeze({
    view: 'W5-AVAILABILITY',
    id: o.id,
    state: 'AVAILABLE',
    read: true,
    source_excerpt: o.excerpts.length ? 'ON_REQUEST' : 'NONE_RECORDED',
    declaration: DECLARATION,
    revision: REVISION,
  });
}

/* ---- source excerpt: provenance, opened on request ---------------------- */
export function sourceExcerpt(record) {
  const o = admit(record);
  if (!o) return null;
  const common = { view: 'W5-SOURCE-EXCERPT', id: o.id, asks_before: false, asks_after: false, is_answer: false };
  if (!o.excerpts.length) {
    return deepFreeze(Object.assign(common, {
      available: false, excerpts: [], cite: null, opens: null,
      note: 'No quoted source text is recorded for this method.',
    }));
  }
  return deepFreeze(Object.assign(common, {
    available: true,
    excerpts: o.excerpts,
    cite: [o.source_document_title, locatorText(o)].filter(Boolean).join(' · ') || null,
    opens: 'ON_REQUEST',
    note: 'Where this method came from. It is not an answer, and there is nothing to check against it.',
  }));
}

/* ---- learning-object card ----------------------------------------------- */
export function learningObjectCard(record, conceptId) {
  const o = admit(record);
  if (!o) return null;
  return deepFreeze({
    view: 'W5-LEARNING-OBJECT-CARD',
    id: o.id,
    title: o.name,
    type_label: TYPES[o.type].label,
    summary: o.purpose || null,
    origin: originOf(o),
    tier: o.source_tier,
    provider: o.provider || null,
    has_source_excerpt: o.excerpts.length > 0,
    open: isConceptId(conceptId) ? { section: 'concept', param: conceptId, anchor: o.id } : null,
    availability: availability(o),
  });
}

/* ---- learning-object detail --------------------------------------------- */
export function learningObjectDetail(record, context = {}) {
  const o = admit(record);
  if (!o) return null;
  const concepts = [...new Set((context && Array.isArray(context.concepts) ? context.concepts : [])
    .filter(isConceptId))].sort(byString);
  return deepFreeze({
    view: 'W5-LEARNING-OBJECT-DETAIL',
    id: o.id,
    title: o.name,
    type_label: TYPES[o.type].label,
    purpose: o.purpose || null,
    method: o.content,
    how_to_use: o.how_to_use || null,
    provenance: {
      provider: o.provider || null,
      document: o.source_document_title || null,
      locator: locatorText(o),
      pages: o.pages,
      line: o.line,
      tier: o.source_tier,
      origin: originOf(o),
      source_states: o.source_states || null,
      method_adds: o.model_adds || null,
    },
    source_excerpt: sourceExcerpt(o),
    concepts: concepts.map(cid => ({ concept_id: cid, open: { section: 'concept', param: cid, anchor: o.id } })),
    availability: availability(o),
  });
}

/* ---- concept attachment -------------------------------------------------- */
export function conceptAttachment(conceptId, pedagogyBlock) {
  if (!isConceptId(conceptId)) return null;
  const list = pedagogyBlock && Array.isArray(pedagogyBlock.learner_facing) ? pedagogyBlock.learner_facing : [];
  const admitted = list.map(admit).filter(Boolean);
  const copies = new Map();
  for (const o of admitted) copies.set(o.id, (copies.get(o.id) || 0) + 1);
  const cards = admitted
    .filter(o => copies.get(o.id) === 1)
    .map(o => learningObjectCard(o, conceptId))
    .sort((a, b) => byString(a.id, b.id));
  return deepFreeze({
    view: 'W5-CONCEPT-ATTACHMENT',
    concept_id: conceptId,
    heading: 'Learning methods',
    cards,
    count: cards.length,
    empty: cards.length ? null : 'This concept has no learning method to show.',
    read_only: cards.length ? 'A method is read, not declared against. Nothing is recorded.' : null,
  });
}

/* ---- index: which concepts carry each object, from shards the caller holds */
export function indexLearningObjects(entries) {
  const seen = new Map();
  const conflicted = new Set();
  for (const e of Array.isArray(entries) ? entries : []) {
    if (!e || !isConceptId(e.concept_id)) continue;
    const list = e.pedagogy && Array.isArray(e.pedagogy.learner_facing) ? e.pedagogy.learner_facing : [];
    for (const o of list.map(admit).filter(Boolean)) {
      const key = JSON.stringify(o);
      const prev = seen.get(o.id);
      if (prev && prev.key !== key) { conflicted.add(o.id); continue; }
      if (!prev) seen.set(o.id, { key, record: o, concepts: new Set() });
      seen.get(o.id).concepts.add(e.concept_id);
    }
  }
  const byId = {};
  for (const id of [...seen.keys()].sort(byString)) {
    if (conflicted.has(id)) continue;
    byId[id] = { record: seen.get(id).record, concepts: [...seen.get(id).concepts].sort(byString) };
  }
  return deepFreeze({ byId, ids: Object.keys(byId), conflicted: [...conflicted].sort(byString) });
}

/* ---- components: W1's builders in, W1-shaped nodes out ------------------- */
const BUILDERS = Object.freeze(['h', 'owned', 'badge', 'tierBadge', 'sourceQuote', 'kv', 'empty', 'notice']);

export function components(ui) {
  for (const k of BUILDERS) {
    if (!ui || typeof ui[k] !== 'function') throw new TypeError(`components() needs W1's ${k}()`);
  }
  const { h, owned, badge, tierBadge, sourceQuote, kv, empty, notice } = ui;
  const W = (tag, props, ...kids) => owned('W5', tag, props, ...kids);
  const conceptLabel = cid => (typeof ui.conceptName === 'function' ? ui.conceptName(cid) : cid);
  const conceptLink = c => (typeof ui.link === 'function'
    ? ui.link(c.open.section, c.open.param, null, conceptLabel(c.concept_id))
    : conceptLabel(c.concept_id));

  function AvailabilityState(vm) {
    if (!vm || vm.view !== 'W5-AVAILABILITY') return null;
    return h('div', { class: 'row', 'data-availability': vm.state },
      badge('Read only', 'quiet', 'solid', 'A learning method is read, not declared against'),
      badge('Nothing is recorded', 'quiet', 'dotted'),
      vm.source_excerpt === 'ON_REQUEST' ? badge('Source text available', 'info', 'solid') : null);
  }

  function SourceExcerpt(vm) {
    if (!vm || vm.view !== 'W5-SOURCE-EXCERPT') return null;
    if (!vm.available) return h('p', { class: 'small muted', 'data-source-excerpt': vm.id }, vm.note);
    return h('details', { class: 'lo-excerpt', 'data-source-excerpt': vm.id },
      h('summary', null, 'Show the source text this method was drawn from'),
      vm.excerpts.map(x => sourceQuote('W5', x, vm.cite)),
      h('p', { class: 'small muted', style: 'margin:6px 0 0' }, vm.note));
  }

  function LearningObjectCard(vm) {
    if (!vm || vm.view !== 'W5-LEARNING-OBJECT-CARD') return null;
    return h('article', { class: 'lo-card', 'data-learning-object': vm.id },
      h('div', { class: 'row between', style: 'align-items:start' },
        W('h3', { style: 'margin:0' }, vm.title),
        h('span', { class: 'row' }, badge(vm.type_label, 'quiet'), tierBadge(vm.tier))),
      vm.summary ? W('p', { class: 'small muted', style: 'margin:6px 0 8px' }, vm.summary) : null,
      h('div', { class: 'list-meta' }, vm.origin.label,
        vm.provider ? [' · ', W('span', null, vm.provider)] : null),
      AvailabilityState(vm.availability));
  }

  function LearningObjectDetail(vm) {
    if (!vm || vm.view !== 'W5-LEARNING-OBJECT-DETAIL') return null;
    const p = vm.provenance;
    return h('article', { class: 'lo-detail stack', 'data-learning-object': vm.id },
      h('div', { class: 'row between', style: 'align-items:start' },
        W('h2', { style: 'margin:0' }, vm.title),
        h('span', { class: 'row' }, badge(vm.type_label, 'quiet'), tierBadge(p.tier))),
      vm.purpose ? W('p', { class: 'muted' }, vm.purpose) : null,
      W('p', null, vm.method),
      vm.how_to_use ? h('div', { class: 'method-use' }, h('div', { class: 'label' }, 'How to use it'),
        W('p', { style: 'margin:2px 0 0' }, vm.how_to_use)) : null,
      h('section', null, h('h3', null, 'Where this method came from'),
        kv([
          ['Origin', p.origin.label],
          p.provider ? ['Provider', W('span', null, p.provider)] : null,
          p.document ? ['Document', W('span', null, [p.document, p.locator].filter(Boolean).join(' · '))] : null,
          p.source_states ? ['The source states', W('span', null, p.source_states)] : null,
          p.method_adds ? ['The method adds', W('span', null, p.method_adds)] : null,
        ]),
        p.origin.note ? h('p', { class: 'small muted' }, p.origin.note) : null),
      SourceExcerpt(vm.source_excerpt),
      vm.concepts.length ? h('section', null, h('h3', null, 'Concepts this method is attached to'),
        h('ul', { class: 'plain' }, vm.concepts.map(c => h('li', { 'data-concept': c.concept_id }, conceptLink(c))))) : null,
      AvailabilityState(vm.availability));
  }

  function ConceptAttachment(vm) {
    if (!vm || vm.view !== 'W5-CONCEPT-ATTACHMENT') return null;
    return h('section', { class: 'lo-attachment', 'data-concept-attachment': vm.concept_id },
      h('h2', null, vm.count ? `${vm.heading} (${vm.count})` : vm.heading),
      vm.count
        ? h('ul', { class: 'list' }, vm.cards.map(c => h('li', { style: 'padding:14px 16px' }, LearningObjectCard(c))))
        : empty(vm.empty),
      vm.read_only ? notice('info', 'Read only', vm.read_only) : null);
  }

  return Object.freeze({ LearningObjectCard, LearningObjectDetail, SourceExcerpt, ConceptAttachment, AvailabilityState });
}
