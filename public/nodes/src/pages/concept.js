/* =========================================================================
   concept.js — one concept: what the source establishes, and where it connects.

   In the public version (M010.7) the source's words are not reproduced: each
   statement keeps its number, classes and citation, each relationship its
   type and ends, each linked question its paper and number, and the page
   says once, at the top, why the text is absent. Current affairs are not
   part of the public version, and the page links to none.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';
import { signalOf, stateOf } from '../core/domain.js';
import { card, empty, notice, badge, classBadge, statusBadge, tierBadge, sourceQuote, revisionBadge, kv, link }
  from '../ui/components.js';
import { pageHead, notFound, itemsOf, progressOf, nextItem, humanize, itemHref, optionsList, conceptName,
         paperMeta, PUBLIC, notReproduced, caPrivate, citation, thirdPartyMethod, methodNotReproduced }
  from '../ui/parts.js';
import * as W5 from '../w5/pedagogy.js';

/* W5's components, built once with W1's own builders: W5 renders with this
   application's escaping and content-ownership marking and imports nothing. */
const W5UI = W5.components({ h, owned, badge, tierBadge, sourceQuote, kv, empty, notice, conceptName, link });

const SECTIONS = [
  ['core', 'Core idea'], ['atoms', 'Knowledge statements'], ['relationships', 'Relationships'],
  ['sources', 'Sources'], ['pyq', 'Previous-year questions'], ['ca', 'Current affairs'],
  ['methods', 'Learning methods'], ['limits', 'Limits'],
];

function jumpTo(id) {
  return () => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: 'start' });
    const hd = el.querySelector('h2');
    if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); }
  };
}

export async function render({ route, store }) {
  const cid = route.param;
  const sum = cid ? store.conceptSummary(cid) : null;
  if (!sum) return notFound(cid ? `concept ${cid}` : 'an unnamed concept', ['Open the syllabus', href('syllabus')]);
  const d = await store.concept(cid);
  const c = d.concept;
  const items = itemsOf(cid);
  const prog = progressOf(items);
  const next = nextItem(items);
  const anchor = c.syllabus[0] || null;
  const studyHref = next ? href('study', cid, { item: next.id }) : null;
  const studyText = prog.opened ? 'Continue studying' : 'Start studying';

  /* ---------------------------------------------------------------- core idea */
  const def = c.definition || {};
  /* a statement's place in this concept, for a public page that cannot quote it */
  const atomNo = new Map(d.atoms.map((a, i) => [a.id, i + 1]));
  const endLabel = end => (end.label != null ? end.label
    : end.kind === 'ATOM' && atomNo.has(end.id) ? `Statement ${atomNo.get(end.id)}` : 'A knowledge statement');
  const core = card({ id: 'core', title: 'Core idea', hint: 'The source’s own sentence', testid: 'concept-core' },
    PUBLIC && (def.document_title || def.document_id)
      ? [h('p', { style: 'margin:0' }, 'The source’s own defining sentence is at ', citation(def), '.'),
         h('div', { class: 'row', style: 'margin-top:8px' }, classBadge(def.information_class))]
      : def.source_stated_passage
      ? [sourceQuote('W3', def.source_stated_passage,
          [def.document_title || def.document_id, def.printed_page != null ? `p. ${def.printed_page}` : null].filter(Boolean).join(' · ')),
         h('div', { class: 'row', style: 'margin-top:8px' }, classBadge(def.information_class)),
         def.note ? owned('W3', 'p', { class: 'small muted', style: 'margin:8px 0 0' }, def.note) : null]
      : empty('No defining passage', 'W3 publishes no defining sentence for this concept. The statements below are what the source establishes.'));

  /* ---------------------------------------------------------------- knowledge statements */
  const atoms = card({ id: 'atoms', title: `Knowledge statements (${d.atoms.length})`, flush: true, testid: 'concept-atoms',
                       hint: PUBLIC ? 'Each is matched to a passage in its cited source'
                                    : 'Each is matched to a verbatim passage in its source' },
    d.atoms.length ? h('ol', { class: 'list atoms' }, d.atoms.map((a, i) => h('li', { 'data-atom': a.id },
      PUBLIC ? h('p', { class: 'statement' }, `Statement ${i + 1}`) : owned('W3', 'p', { class: 'statement' }, a.statement),
      h('div', { class: 'row' },
        classBadge(a.information_class),
        a.revision_eligible ? badge('Revision target', 'info') : badge('Not a revision target', 'quiet', 'struck'),
        a.temporal_status ? h('span', { class: 'pill' }, owned('W3', 'span', null, humanize(a.temporal_status))) : null,
        owned('W3', 'span', { class: 'small muted' },
          [a.document_title, a.printed_page != null ? `p. ${a.printed_page}` : null].filter(Boolean).join(' · '))),
      a.evidence ? h('details', null, h('summary', null, 'Source passage'),
        sourceQuote('W3', a.evidence, [a.section, a.block_id].filter(Boolean).join(' · ')),
        a.reviewer ? h('p', { class: 'small muted', style: 'margin:6px 0 0' }, 'Reviewed by ', owned('W3', 'span', null, a.reviewer)) : null)
        : null)))
      : h('div', { class: 'card-body' }, empty('No statements', 'W3 publishes no knowledge statement for this concept.')));

  /* ---------------------------------------------------------------- relationships */
  const rel = d.relationships.derived;
  const relationships = card({ id: 'relationships', title: `Relationships (${rel.length})`, flush: true,
                               hint: 'How statements relate, as W3 reads its source', testid: 'concept-relationships' },
    rel.length ? h('ul', { class: 'list' }, rel.map(e => h('li', { style: 'padding:12px 16px' },
      h('div', { class: 'edge' },
        PUBLIC ? h('div', { class: 'small' }, endLabel(e.from)) : owned('W3', 'div', { class: 'small' }, e.from.label || e.from.id),
        owned('W3', 'span', { class: 'badge warn dashed' }, humanize(e.type)),
        PUBLIC ? h('div', { class: 'small' }, endLabel(e.to)) : owned('W3', 'div', { class: 'small' }, e.to.label || e.to.id)),
      h('div', { class: 'row', style: 'margin-top:6px' }, classBadge(e.information_class), statusBadge(e.status)),
      (e.evidence || e.caution) ? h('details', null, h('summary', null, 'Basis'),
        e.evidence ? sourceQuote('W3', e.evidence, e.block) : null,
        e.caution ? owned('W3', 'p', { class: 'small muted', style: 'margin:6px 0 0' }, e.caution) : null) : null)))
      : h('div', { class: 'card-body' }, empty('No relationship published', 'W3 publishes no relationship between this concept’s statements.')));

  /* ---------------------------------------------------------------- sources */
  const docs = new Map();
  for (const a of d.atoms) {
    const key = a.document_id || 'unrecorded';
    const e = docs.get(key) || { title: a.document_title || key, pages: new Set(), n: 0, reviewers: new Set() };
    e.n += 1;
    if (a.printed_page != null) e.pages.add(a.printed_page);
    if (a.reviewer) e.reviewers.add(a.reviewer);
    docs.set(key, e);
  }
  const sources = card({ id: 'sources', title: 'Sources', hint: 'Where the statements come from', flush: true, testid: 'concept-sources' },
    docs.size ? h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
      h('thead', null, h('tr', null, h('th', null, 'Document'), h('th', null, 'Pages'),
        h('th', null, 'Statements'), h('th', null, 'Reviewed by'))),
      h('tbody', null, [...docs.values()].map(e => h('tr', null,
        owned('W3', 'td', null, e.title),
        h('td', { class: 'mono' }, [...e.pages].sort((x, y) => x - y).join(', ') || '—'),
        h('td', { class: 'mono' }, String(e.n)),
        owned('W3', 'td', null, [...e.reviewers].join(', ') || '—'))))))
      : h('div', { class: 'card-body' }, empty('No source recorded')));

  /* ---------------------------------------------------------------- PYQ */
  const pq = d.pyq;
  const pyq = card({ id: 'pyq', title: `Previous-year questions (${pq.study.length})`, flush: true, testid: 'concept-pyq',
                     hint: PUBLIC ? 'Links W2 publishes as usable for study, by paper and number'
                                  : 'Links W2 publishes as usable for study' },
    pq.study.length ? h('ul', { class: 'list' }, pq.study.map(q => {
      const it = store.item('PRACTICE:pyq:' + q.question_id);
      return h('li', { class: 'question', 'data-question': q.question_id },
        h('div', { class: 'row between' },
          h('span', { class: 'q-meta' }, paperMeta(q, `Q${q.number != null ? q.number : '?'}`)),
          h('span', { class: 'row' }, badge('Linked for study', 'info'), badge('No official answer', 'quiet', 'dotted'))),
        PUBLIC ? null : owned('W2', 'p', { class: 'statement', style: 'margin:8px 0 0' }, q.stem),
        PUBLIC ? null : optionsList(q.options),
        q.caveat ? h('div', { style: 'margin-top:10px' }, notice('info', 'W2 note', owned('W2', 'span', null, q.caveat))) : null,
        it ? h('div', { class: 'row', style: 'margin-top:10px' },
          h('a', { class: 'btn small', href: itemHref(it) }, 'Read it in study')) : null);
    })) : h('div', { class: 'card-body' }, empty('No question linked for study', 'W2 publishes no question link for this concept as usable for study.')));

  /* ---------------------------------------------------------------- current affairs */
  const ca = d.ca;
  const caCard = PUBLIC ? card({ id: 'ca', title: 'Current affairs', testid: 'concept-ca' }, caPrivate())
    : card({ id: 'ca', title: `Current affairs (${ca.items.length})`, flush: true, testid: 'concept-ca',
                        hint: 'W4 items linked to this concept' },
    ca.items.length ? [
      h('div', { class: 'card-body', style: 'border-bottom:1px solid var(--line)' },
        notice('limit', 'Tier 4', 'Every item here is coaching material attached by a draft link. None of it is usable as fact.')),
      h('ul', { class: 'list' }, ca.items.map(x => h('li', null,
        h('a', { class: 'list-row', href: href('ca', x.id), 'data-ca': x.id },
          h('div', { style: 'min-width:0' },
            owned('W4', 'div', { class: 'list-title' }, x.title),
            h('div', { class: 'list-meta' }, owned('W4', 'span', null, x.provider), ' · observed ',
              owned('W4', 'span', null, (x.observed_at || []).join(', ') || 'date not stated'),
              ` · ${x.claim_count || 0} claims`)),
          h('div', { class: 'list-side' },
            badge('Tier ' + x.authority_tier, 'warn', 'dashed'),
            x.usable_as_fact ? null : badge('Not usable as fact', 'quiet', 'dotted'))))))]
      : h('div', { class: 'card-body' },
        ca.message ? owned('W4', 'p', { style: 'margin:0' }, ca.message)
                   : empty('No current-affairs item linked', 'W4 links no item to this concept.'),
        ca.message_note ? owned('W4', 'p', { class: 'small muted', style: 'margin:6px 0 0' }, ca.message_note) : null));

  /* ---------------------------------------------------------------- learning methods (W5) */
  /* W5's own view model and components. This page reads pedagogy.learner_facing
     and nothing else, so a withheld method leaves no trace: no title, no count,
     no notice, no placeholder. A concept whose methods are all withheld renders
     exactly as a concept with none. */
  const attachment = W5.conceptAttachment(cid, d.pedagogy);
  const methodsSection = W5UI.ConceptAttachment(attachment);
  if (methodsSection) {
    for (const el of methodsSection.querySelectorAll('[data-learning-object]')) {
      const record = (d.pedagogy.learner_facing || []).find(o => o.id === el.dataset.learningObject);
      if (PUBLIC && thirdPartyMethod(record)) el.append(methodNotReproduced());
      el.append(h('div', { class: 'row', style: 'margin-top:8px' },
        h('a', { class: 'btn ghost small', href: href('method', el.dataset.learningObject) }, 'Open this method')));
    }
  }
  const methods = card({ id: 'methods', testid: 'concept-methods' }, methodsSection);

  /* ---------------------------------------------------------------- limits */
  const limits = card({ id: 'limits', title: 'What this page cannot tell you', testid: 'concept-limits' },
    d.limitations.length ? h('ul', { class: 'plain' }, d.limitations.map(x => owned('W3', 'li', null, x)))
                         : empty('No limit recorded'));

  /* ---------------------------------------------------------------- side */
  const engine = {};
  for (const it of items) {
    if (!it.revision_eligible || stateOf(it).exposure.state !== 'EXPOSED') continue;
    const v = signalOf(it);
    if (v.refused) continue;
    engine[v.state] = (engine[v.state] || 0) + 1;
  }
  const side = h('aside', { class: 'stack sticky', 'aria-label': 'Study and page sections' },
    card({ title: 'Study this concept', testid: 'concept-study' },
      kv([['Study items', String(prog.total)], ['Opened', String(prog.opened)], ['Declared', String(prog.declared)]]),
      Object.keys(engine).length ? h('div', { class: 'row', style: 'margin-top:10px' },
        Object.entries(engine).map(([st, n]) => h('span', { class: 'row', style: 'gap:4px' }, revisionBadge(st), h('span', { class: 'mono' }, '× ' + n)))) : null,
      studyHref ? h('a', { class: 'btn', style: 'margin-top:12px;width:100%', href: studyHref, 'data-testid': 'study-this-concept' }, studyText)
                : empty('No study items')),
    card({ title: 'On this page', flush: true },
      h('nav', { class: 'jump', 'aria-label': 'Sections of this page' },
        SECTIONS.map(([id, t]) => h('button', { type: 'button', class: 'btn ghost', onClick: jumpTo(id) }, t)))));

  return {
    title: sum.name,
    nav: 'syllabus',
    crumbs: [['Syllabus', href('syllabus')], anchor ? [anchor.code, href('syllabus', anchor.id)] : null, [conceptName(cid)]].filter(Boolean),
    node: h('div', null,
      pageHead({
        eyebrow: 'Concept',
        title: c.name, titleOwner: 'W3',
        badges: [
          ...c.syllabus.map(a => h('a', { class: 'pill', href: href('syllabus', a.id) }, `${a.code} · `, owned('SYLLABUS', 'span', null, a.internal_label || ''))),
          statusBadge(c.status), classBadge(c.information_class),
          c.domain ? h('span', { class: 'pill' }, owned('W3', 'span', null, c.domain)) : null,
          ...(c.aliases || []).map(a => h('span', { class: 'pill' }, 'also ', owned('W3', 'span', null, a))),
        ],
        lede: prog.opened ? `Study status: ${prog.opened} of ${prog.total} study items opened, ${prog.declared} declared.`
                          : `Study status: not started. ${prog.total} study items.`,
        actions: studyHref ? [h('a', { class: 'btn', href: studyHref }, studyText)] : null,
      }),
      PUBLIC ? h('div', { style: 'margin-bottom:12px' }, notReproduced(null, 'concept-public')) : null,
      h('div', { class: 'split' }, h('div', { class: 'stack' }, core, atoms, relationships, sources, pyq, caCard, methods, limits), side)),
  };
}
