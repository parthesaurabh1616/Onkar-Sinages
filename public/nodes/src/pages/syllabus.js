/* =========================================================================
   syllabus.js — UPSC → Paper → Section → Concepts.

   The spine is the official syllabus, verbatim. There is no topic layer
   between a section and its concepts, and none is invented.

   THE PUBLIC VERSION (M010.7) does not reproduce the official wording. The
   structure stays - papers, section codes, the project's own short labels,
   and the concepts anchored to each section - and the page says where the
   wording can be read.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';
import { card, empty, notice, badge, statusBadge, sourceQuote } from '../ui/components.js';
import { pageHead, notFound, itemsOf, progressOf, cidOf, PUBLIC } from '../ui/parts.js';

const WORDING_WITHHELD = 'The official syllabus wording is not reproduced in the public version. '
  + 'Use the UPSC notification for the original text.';

export async function render({ route, store }) {
  return route.param ? section(route.param, store) : index(store);
}

function counts(sec, store) {
  const cids = sec.concepts.map(cidOf).filter(c => store.shell.concepts[c]);
  const items = cids.flatMap(c => itemsOf(c));
  const p = progressOf(items);
  return { concepts: cids.length, items: p.total, opened: p.opened };
}

function index(store) {
  const syl = store.shell.syllabus;
  const papers = syl.papers.map(p => {
    const materialised = p.status === 'MATERIALISED';
    return card({
      title: p.label, testid: 'paper-' + p.id, flush: true,
      hint: p.descriptor ? owned('UPSC', 'span', null, p.descriptor) : null,
      actions: [materialised ? badge(`${p.sections.length} sections`, 'quiet') : statusBadge(p.status)],
    },
    !materialised ? h('div', { class: 'card-body', style: 'border-bottom:1px solid var(--line)' },
      notice('limit', 'Not materialised', PUBLIC
        ? 'This paper is in the official syllabus, but no concept is anchored to its components in this workspace.'
        : p.why_not_materialised),
      !PUBLIC && p.note ? owned('UPSC', 'p', { class: 'small muted', style: 'margin:8px 0 0' }, p.note) : null) : null,
    h('ul', { class: 'tree' }, p.sections.map(sec => {
      const c = sec.id ? counts(sec, store) : null;
      const body = [
        h('span', { class: 'code' }, sec.code),
        h('span', { style: 'min-width:0' },
          PUBLIC
            ? owned('SYLLABUS', 'span', { class: 'list-title', style: 'display:block' }, sec.internal_label || sec.code)
            : owned('UPSC', 'span', { class: 'list-title', style: 'display:block' }, sec.official_wording),
          !PUBLIC && sec.internal_label ? h('span', { class: 'list-meta', style: 'display:block' },
            'Short label: ', owned('SYLLABUS', 'span', null, sec.internal_label)) : null),
        h('span', { class: 'list-side' }, c
          ? [badge(`${c.concepts} concepts`, c.concepts ? 'info' : 'quiet', c.concepts ? 'solid' : 'dotted'),
             c.items ? h('span', { class: 'small muted' }, `${c.opened} of ${c.items} opened`) : null]
          : statusBadge('NOT_MATERIALISED')),
      ];
      return h('li', { class: 'section' }, sec.id
        ? h('a', { class: 'section-link', href: href('syllabus', sec.id), 'data-section': sec.id }, body)
        : h('div', { class: 'section-link', 'data-section': sec.code, 'aria-disabled': 'true' }, body));
    })));
  });

  return {
    title: 'Syllabus',
    crumbs: [['Syllabus']],
    node: h('div', null,
      pageHead({ eyebrow: owned('UPSC', 'span', null, syl.exam), title: 'Syllabus',
                 lede: PUBLIC
                   ? 'The official syllabus structure. Each section opens the concepts anchored to it; each concept opens its study page.'
                   : 'The official syllabus, word for word. Each section opens the concepts anchored to it; each concept opens its study page.' }),
      h('div', { class: 'stack' },
        PUBLIC ? notice('boundary', 'Public version', WORDING_WITHHELD) : null,
        notice('info', 'Structure', syl.topic_layer_note), ...papers)),
  };
}

function section(id, store) {
  const found = store.sectionOf(id);
  if (!found || !found.section.id) return notFound(`syllabus section ${id}`, ['Back to the syllabus', href('syllabus')]);
  const { paper, section: sec } = found;
  const cids = sec.concepts.map(cidOf).filter(c => store.shell.concepts[c]);

  const tiles = cids.map(cid => {
    const c = store.shell.concepts[cid];
    const p = progressOf(itemsOf(cid));
    return h('a', { class: 'card concept-tile', href: href('concept', cid), 'data-concept': cid },
      h('div', { class: 'row between', style: 'align-items:start;flex-wrap:nowrap' },
        owned('W3', 'h3', { style: 'margin:0' }, c.name), statusBadge(c.status)),
      c.domain ? owned('W3', 'div', { class: 'list-meta' }, c.domain) : null,
      h('div', { class: 'tile-counts' },
        h('span', null, h('b', null, String(c.counts.atoms)), ' statements'),
        h('span', null, h('b', null, String(p.total)), ' study items'),
        h('span', null, h('b', null, String(c.counts.pyq_study)), ' PYQ'),
        PUBLIC ? null : h('span', null, h('b', null, String(c.counts.ca_items)), ' current affairs')),
      h('div', { class: 'small', style: 'margin-top:8px' },
        p.opened ? `${p.opened} of ${p.total} opened` : 'Not started'));
  });

  return {
    title: `${sec.code} · Syllabus`,
    nav: 'syllabus',
    crumbs: [['Syllabus', href('syllabus')], [sec.code]],
    node: h('div', null,
      pageHead({ eyebrow: `${paper.label} · ${sec.code}`, title: sec.internal_label || sec.code, titleOwner: 'SYLLABUS',
                 badges: [statusBadge(sec.status), badge(`${cids.length} concepts`, 'quiet')] }),
      h('div', { class: 'stack' },
        PUBLIC ? notice('boundary', 'Public version', WORDING_WITHHELD)
               : sourceQuote('UPSC', sec.official_wording, 'Official syllabus wording · Tier 1'),
        notice('info', 'Structure', store.shell.syllabus.topic_layer_note),
        tiles.length
          ? h('div', { class: 'concept-grid', 'data-testid': 'concept-grid' }, tiles)
          : empty('No concept is anchored to this section', PUBLIC
              ? 'W3 has anchored no concept here.'
              : 'W3 has anchored no concept here. Current-affairs items reach the workspace through the concepts they link to, on the Current Affairs page.'))),
  };
}
