/* =========================================================================
   search.js — exact text search over published material.

   Case-insensitive substring match, nothing more: no stemming, no fuzzy
   match, no embeddings, no ranking by meaning. The two larger shards are read
   only when there is a query to run against them.

   THE PUBLIC VERSION (M010.7) searches what it publishes: concept names and
   aliases, syllabus sections by code and short label, and the names of
   learning methods. Question text, current affairs and the source headings
   recall items were named after are not published, so nothing searches them
   and no shard carrying them is read.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';
import { card, empty, badge, tierBadge, notice } from '../ui/components.js';
import { pageHead, highlight, norm, conceptName, itemHref, kindLabel, paperMeta, PUBLIC, NOT_REPRODUCED }
  from '../ui/parts.js';
import * as W2 from '../w2/pyq.js';

const CAP = 10;

function group({ key, title, count, rows, more }) {
  return card({ title: `${title} (${count})`, flush: true, testid: 'search-' + key },
    h('ul', { class: 'list' }, rows),
    count > rows.length && more ? h('div', { class: 'card-foot' }, h('a', { href: more[1] }, more[0])) : null);
}

/* `extra.attrs` go on the row itself; `extra.after` is a line under the link */
function row(link, title, meta, side, extra = {}) {
  return h('li', extra.attrs || null, h('a', { class: 'list-row', href: link },
    h('div', { style: 'min-width:0' }, h('div', { class: 'list-title' }, title),
      meta ? h('div', { class: 'list-meta' }, meta) : null),
    side ? h('div', { class: 'list-side' }, side) : null),
    extra.after || null);
}

/* the part of a long text around its first match */
function snippet(text, q, width = 220) {
  const src = String(text || '');
  if (src.length <= width) return src;
  const at = src.toLowerCase().indexOf(q);
  if (at < 0) return src.slice(0, width) + '…';
  const from = Math.max(0, at - 60);
  return (from ? '…' : '') + src.slice(from, from + width) + (from + width < src.length ? '…' : '');
}

export async function render({ route, store }) {
  const raw = (route.query.q || '').trim();
  const input = document.getElementById('q');
  if (input && document.activeElement !== input) input.value = raw;
  const head = pageHead({
    eyebrow: 'Search',
    title: raw ? ['Results for “', owned('LEARNER', 'span', null, raw), '”'] : 'Search',
    lede: PUBLIC
      ? 'Exact text match across concept names, syllabus sections and learning methods. Nothing is matched by meaning.'
      : 'Exact text match across concepts, syllabus, study items, learning methods, past questions and current affairs. Nothing is matched by meaning.',
  });
  const out = node => ({ title: 'Search', crumbs: [['Search']], node: h('div', null, head, node) });
  if (!raw) return out(empty('Type a word or phrase', 'Use the search box at the top. Press / from anywhere to jump to it.'));
  if (raw.length < 2) return out(empty('Enter at least two characters'));

  const n = norm(raw);
  const ql = raw.toLowerCase();
  const s = store.shell;
  const concepts = Object.values(s.concepts).filter(c => norm([c.name, ...(c.aliases || [])].join(' | ')).includes(n));
  const sections = s.syllabus.papers.flatMap(p => p.sections.map(sec => ({ p, sec })))
    .filter(({ sec }) => norm([sec.code, sec.official_wording, sec.internal_label].join(' | ')).includes(n));
  const methods = Object.values(s.learning_objects || {}).filter(o => norm(o.name).includes(n));
  const items = PUBLIC ? [] : Object.values(s.items).filter(i => i.kind === 'RECALL' && norm(i.label).includes(n));
  const [pyq, ca] = PUBLIC ? [{ questions: [] }, { items: [] }] : await Promise.all([store.pyq(), store.ca()]);
  const pyqHits = pyq.questions.filter(r => norm(r.stem + ' ' + Object.values(r.options || {}).join(' ')).includes(n));
  const caHits = ca.items.filter(i => norm(i.title + ' ' + (i.summary || '')).includes(n));
  const total = concepts.length + sections.length + methods.length + items.length + pyqHits.length + caHits.length;

  const groups = [];
  if (concepts.length) {
    groups.push(group({ key: 'concepts', title: 'Concepts', count: concepts.length,
      rows: concepts.map(c => row(href('concept', c.id), highlight('W3', 'span', c.name, ql),
        [owned('W3', 'span', null, c.domain || ''), ` · ${c.counts.atoms} statements`])) }));
  }
  if (sections.length) {
    groups.push(group({ key: 'syllabus', title: 'Syllabus', count: sections.length,
      rows: sections.map(({ p, sec }) => row(sec.id ? href('syllabus', sec.id) : href('syllabus'),
        PUBLIC ? highlight('SYLLABUS', 'span', sec.internal_label || sec.code, ql)
               : highlight('UPSC', 'span', sec.official_wording, ql),
        `${p.label} · ${sec.code}${sec.id ? '' : ' · not materialised'}`)) }));
  }
  if (items.length) {
    groups.push(group({ key: 'items', title: 'Study items, by source section', count: items.length,
      rows: items.slice(0, CAP).map(i => row(itemHref(i), highlight('W3', 'span', i.label, ql),
        [kindLabel(i), ' · ', conceptName(i.concept)])) }));
  }
  if (methods.length) {
    groups.push(group({ key: 'methods', title: 'Learning methods', count: methods.length,
      rows: methods.map(o => row(href('method', o.id), highlight('W5', 'span', o.name, ql),
        ['On ', o.concepts.map((c, k) => [k ? ', ' : '', conceptName(c)])])) }));
  }
  if (pyqHits.length) {
    const pyqIdx = await store.pyqIndex(W2);
    groups.push(group({ key: 'pyq', title: 'Past questions', count: pyqHits.length,
      rows: pyqHits.slice(0, CAP).map(r => {
        const practice = r.study_concept ? store.item('PRACTICE:pyq:' + r.id) : null;
        const view = W2.getPYQ(pyqIdx, r.id);
        const twin = view && (view.twin.official || view.twin.compilation);
        return row(practice ? itemHref(practice) : href('pyq', null, { text: raw, year: r.year }),
          highlight('W2', 'span', snippet(r.stem, ql), ql),
          paperMeta(r, r.number != null ? 'Q' + r.number : 'source Q' + r.source_number),
          [W2.authorityOf(r) ? tierBadge(W2.authorityOf(r).tier) : null,
           practice ? badge('Linked for study', 'info') : null],
          { attrs: { 'data-question': r.id },
            after: twin ? h('p', { class: 'small muted', style: 'margin:0 16px 10px', 'data-testid': 'search-pyq-twin' },
              'The same printed question also appears in this corpus as ',
              h('a', { href: href('pyq', twin) }, twin === view.twin.official ? 'the official UPSC paper' : 'a compilation copy'),
              '.') : null });
      }),
      more: [`Open all ${pyqHits.length} in the question browser`, href('pyq', null, { text: raw })] }));
  }
  if (caHits.length) {
    groups.push(group({ key: 'ca', title: 'Current affairs', count: caHits.length,
      rows: caHits.slice(0, CAP).map(i => row(href('ca', i.id), highlight('W4', 'span', i.title, ql),
        [conceptName(i.concept_id), ' · ', owned('W4', 'span', null, i.provider)], [tierBadge(i.authority_tier)])),
      more: [`Open all ${caHits.length} in current affairs`, href('ca', null, { text: raw })] }));
  }

  return out(h('div', { class: 'stack' },
    PUBLIC ? h('div', { 'data-testid': 'search-public' }, notice('boundary', 'Public version',
      `${NOT_REPRODUCED} Question text, current affairs and source headings are not searched here.`)) : null,
    h('p', { class: 'small muted', 'data-testid': 'search-total', style: 'margin:0' }, `${total} ${total === 1 ? 'match' : 'matches'}`),
    total ? groups : empty('Nothing matches', ['No published record contains “', owned('LEARNER', 'span', null, raw), '”.'])));
}
