/* =========================================================================
   parts.js — page-level helpers shared across pages.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';
import { store, PUBLIC } from '../core/store.js';
import { stateOf, declarationOf } from '../core/domain.js';
import { notice } from './components.js';
import { paperFamilyOf } from '../w2/pyq.js';

export { PUBLIC };

export const EXAM = { date: '2027-05-23', label: '23 May 2027' };

/* ---------------------------------------------------------------- the public edition (M010.7) */

/* The public version reproduces no third-party source text. Where that text
   stood, a page says so and points at the citation it keeps; it never shows an
   empty field, and it never writes a replacement. */
export const NOT_REPRODUCED = 'Source text is not reproduced in the public version. Use the cited source for the original material.';
export const CA_PRIVATE = 'Current Affairs is currently available only in the private research workspace.';

export function notReproduced(cite, testid = 'not-reproduced') {
  return h('div', { 'data-testid': testid },
    notice('boundary', 'Public version', NOT_REPRODUCED,
      cite ? h('div', { class: 'small', style: 'margin-top:6px' }, 'Cited source: ', cite) : null));
}

export function caPrivate(testid = 'ca-private') {
  return h('div', { 'data-testid': testid }, notice('info', 'Private workspace', CA_PRIVATE));
}

/* a learning method the project did not write from its own analysis draws on
   third-party material, whose quoted text the public version does not carry */
export const thirdPartyMethod = record => !!record && !/^Project\b/.test(record.provider || '');

export function methodNotReproduced() {
  return h('p', { class: 'small muted', style: 'margin:8px 0 0', 'data-testid': 'method-not-reproduced' },
    'The source text this method draws on is not reproduced in the public version.');
}

/* a citation as W3 records it: document, printed page, block */
export function citation(x) {
  if (!x) return null;
  const parts = [x.document_title || x.document_id, x.printed_page != null ? `p. ${x.printed_page}` : null,
                 x.block_id || null].filter(Boolean);
  return parts.length ? owned('W3', 'span', null, parts.join(' · ')) : null;
}

export function daysToExam(now = new Date()) {
  const ms = Date.parse(EXAM.date + 'T09:30:00+05:30') - now.getTime();
  return Math.max(0, Math.ceil(ms / 86400000));
}

export function pageHead({ eyebrow, title, titleOwner, lede, actions, badges }) {
  return h('header', { class: 'page-head' },
    h('div', { style: 'min-width:0;flex:1 1 520px' },
      eyebrow ? h('p', { class: 'eyebrow' }, eyebrow) : null,
      titleOwner ? owned(titleOwner, 'h1', null, title) : h('h1', null, title),
      badges && badges.filter(Boolean).length ? h('div', { class: 'row', style: 'margin:6px 0 8px' }, badges) : null,
      lede ? h('p', { class: 'lede', style: 'margin-bottom:0' }, lede) : null),
    actions ? h('div', { class: 'row' }, actions) : null);
}

export function notFound(what, back) {
  return {
    title: 'Not found',
    crumbs: [['Not found']],
    node: h('div', null,
      pageHead({ eyebrow: 'Not found', title: 'Nothing is published at this address',
                 lede: `The read model has no record for ${what}. Nothing was created in its place.` }),
      back ? h('a', { class: 'btn secondary', href: back[1] }, back[0]) : null),
  };
}

export const cidOf = x => (typeof x === 'string' ? x : x && x.id);
export const humanize = v => String(v || '').replace(/_/g, ' ').toLowerCase();
export const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ');

export function itemHref(item) {
  return item.surface === 'CA' ? href('ca', item.id) : href('study', item.concept, { item: item.id });
}

/* an item's list label, attributed to the window whose words it is */
export function itemTitle(item) {
  if (!item) return h('span', null, 'Unknown item');
  if (item.surface === 'CA') return owned('W4', 'span', null, item.label);
  if (item.kind === 'PYQ_READING') return owned('W2', 'span', null, item.label);
  if (/^Recall item \d+$/.test(item.label || '')) return h('span', null, item.label);
  return owned('W3', 'span', null, item.label);
}

export function kindLabel(item) {
  if (item.surface === 'CA') return 'Current affairs';
  return item.kind === 'PYQ_READING' ? 'Past question' : 'Recall';
}

export function conceptName(cid, props) {
  const c = store.conceptSummary(cid);
  return owned('W3', 'span', props || null, c ? c.name : String(cid));
}

export function itemsOf(cid) {
  return Object.values(store.shell.items).filter(i => i.concept === cid).sort((a, b) => a.n - b.n);
}

/* the declaration counted on an item: only in the field its published kind
   registers, only with a value from that vocabulary (core/domain.js declarationOf) */
export function declared(item) {
  const d = declarationOf(item);
  return d ? d.value : null;
}

export function progressOf(items) {
  let opened = 0, decl = 0;
  for (const it of items) {
    const r = stateOf(it);
    if (r.exposure.state === 'EXPOSED') opened += 1;
    if (declared(it)) decl += 1;
  }
  return { total: items.length, opened, declared: decl };
}

export function nextItem(items) {
  /* in the public version a recall item takes no self-assessment - its passage is
     not reproduced - so once opened it stops being the next item to study */
  const done = it => PUBLIC && it.kind === 'RECALL' && stateOf(it).exposure.state === 'EXPOSED';
  return items.find(it => !declared(it) && !done(it)) || items.find(it => !declared(it)) || items[0] || null;
}

/* concepts in official syllabus order; any concept anchored nowhere comes last */
export function orderedConcepts() {
  const seen = new Set();
  const out = [];
  for (const p of store.shell.syllabus.papers) {
    for (const s of p.sections) {
      for (const x of s.concepts) {
        const cid = cidOf(x);
        if (cid && store.shell.concepts[cid] && !seen.has(cid)) { seen.add(cid); out.push(cid); }
      }
    }
  }
  for (const cid of Object.keys(store.shell.concepts)) if (!seen.has(cid)) out.push(cid);
  return out;
}

/* shape + hidden text: the glyph is never the only carrier of meaning */
export function stateGlyph(item) {
  const r = stateOf(item);
  const d = declared(item);
  const opened = r.exposure.state === 'EXPOSED';
  const text = d ? 'Declared' : opened ? 'Opened' : 'Not opened';
  return [h('span', { class: 'glyph', 'aria-hidden': 'true', title: text }, d ? '●' : opened ? '◐' : '○'),
          h('span', { class: 'sr-only' }, text)];
}

/* A question's paper, as two facts kept apart: the family (GS-I or CSAT) by
   W2's published rule, and the paper code exactly as W2 records it. */
export function paperMeta(q, num) {
  const family = paperFamilyOf(q);
  return [
    `${q.year} · `, h('span', { 'data-paper-family': family || '' }, family || 'Paper not recognised'), ` · ${num}`,
    q.paper ? h('span', { class: 'pill', style: 'margin-left:8px', 'data-paper-recorded': q.paper },
                'as recorded: ', owned('W2', 'span', null, q.paper)) : null,
  ];
}

export function optionsList(options, owner = 'W2') {
  const entries = Object.entries(options || {});
  if (!entries.length) return null;
  return h('ol', { class: 'options' }, entries.map(([k, v]) =>
    h('li', null, h('span', { class: 'opt-key' }, `(${k})`), owned(owner, 'span', null, v))));
}

/* exact, case-insensitive substring highlighting. No fuzzy or meaning-based match. */
export function highlight(owner, tag, text, query, props) {
  const src = String(text || '');
  const q = String(query || '').toLowerCase().trim();
  const kids = [];
  if (q) {
    const lower = src.toLowerCase();
    let i = 0;
    for (;;) {
      const at = lower.indexOf(q, i);
      if (at < 0) break;
      if (at > i) kids.push(src.slice(i, at));
      kids.push(h('mark', { class: 'hit' }, src.slice(at, at + q.length)));
      i = at + q.length;
    }
    kids.push(src.slice(i));
  } else {
    kids.push(src);
  }
  return owned(owner, tag, props || null, ...kids);
}
