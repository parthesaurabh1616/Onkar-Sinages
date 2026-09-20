/* =========================================================================
   components.js — shared building blocks.

   Every indicator renders its meaning as words. Tone and border shape only
   reinforce the words, so nothing depends on colour perception.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';

export function badge(text, tone = 'quiet', shape = 'solid', title) {
  return h('span', { class: ['badge', tone, shape], title }, text);
}

const CLASS = {
  VERIFIED_KNOWLEDGE: ['Verified knowledge', 'ok', 'solid'],
  SOURCE_STATED: ['Source-stated', 'info', 'solid'],
  DERIVED_STRUCTURE: ['Derived structure', 'warn', 'dashed'],
  UNVERIFIED: ['Unverified', 'quiet', 'dotted'],
  DEFERRED: ['Deferred', 'quiet', 'struck'],
  MISSING: ['Missing', 'quiet', 'struck'],
};
export function classBadge(ic) {
  const c = CLASS[ic];
  return c ? badge(c[0], c[1], c[2], 'Information class published by W3')
           : badge(ic ? ic.replace(/_/g, ' ') : 'Unclassified', 'quiet', 'dotted');
}

const STATUS = {
  ACTIVE: ['Active', 'ok', 'solid'],
  DRAFT: ['Draft', 'warn', 'dashed'],
  IN_REVIEW: ['In review', 'info', 'solid'],
  UNVERIFIED: ['Unverified', 'quiet', 'dotted'],
  QUARANTINED: ['Quarantined', 'stop', 'solid'],
  NOT_MATERIALISED: ['Not materialised', 'quiet', 'struck'],
};
export function statusBadge(s) {
  const c = STATUS[s];
  return c ? badge(c[0], c[1], c[2], 'Lifecycle status') : badge(String(s || 'Unknown').replace(/_/g, ' '), 'quiet', 'dotted');
}

const TIER = {
  1: ['Tier 1 · official source', 'ok', 'solid'],
  2: ['Tier 2 · NCERT / institutional', 'info', 'solid'],
  3: ['Tier 3 · reputable secondary', 'quiet', 'solid'],
  4: ['Tier 4 · coaching / commentary', 'warn', 'dashed'],
};
export function tierBadge(t) {
  const c = TIER[t];
  return c ? badge(c[0], c[1], c[2], 'Source tier') : null;
}

const REVISION = {
  NEW: ['New', 'quiet', 'dashed'],
  EXPOSED: ['Exposed', 'quiet', 'solid'],
  RECALL_ATTEMPTED: ['Recall attempted', 'info', 'solid'],
  UNCERTAIN: ['Uncertain', 'warn', 'solid'],
  REVISION_DUE: ['Revision due', 'stop', 'solid'],
  REVISITED: ['Revisited', 'ok', 'solid'],
  NOT_ELIGIBLE: ['Not a revision target', 'quiet', 'struck'],
};
export const revisionLabel = st => (REVISION[st] ? REVISION[st][0] : String(st || '').replace(/_/g, ' ').toLowerCase());

export function revisionBadge(state) {
  const c = REVISION[state];
  return c ? badge(c[0], c[1], c[2], 'Revision state from W3’s engine')
           : badge(String(state || '').replace(/_/g, ' '), 'quiet', 'dotted');
}

export const LABEL = {
  RECALLED: 'Recalled', PARTIAL: 'Partial', NOT_RECALLED: 'Not recalled',
  FAMILIAR: 'Familiar', PARTLY_FAMILIAR: 'Partly familiar', UNFAMILIAR: 'Unfamiliar',
  LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High',
  NEEDED: 'Needed', COMPLETE: 'Complete', UNRESOLVED: 'Unresolved', NOT_SET: 'Not set',
  NOT_STUDIED: 'Not studied', AWAITING_SELF_ASSESSMENT: 'Awaiting your declaration',
  LEARNER_DECLARED: 'You declared', LEARNER_REQUESTED_REVISION: 'You requested revision',
  LEARNER_MARKED_COMPLETE: 'You set complete', LEARNER_FLAGGED_UNRESOLVED: 'You flagged unresolved',
  NO_DECLARATION: 'Nothing declared',
};
export const label = v => LABEL[v] || String(v || '').replace(/_/g, ' ').toLowerCase();

export function notice(kind, tag, ...content) {
  return h('div', { class: ['notice', kind], role: 'note' },
    h('span', { class: 'tag' }, tag), h('div', null, ...content));
}

export function card({ title, hint, actions, testid, flush, headingLevel = 'h2', id } = {}, ...body) {
  return h('section', { class: 'card', 'data-testid': testid, id, 'aria-labelledby': id ? id + '-h' : undefined },
    (title || hint || actions) ? h('div', { class: 'card-head' },
      h('div', null, title ? h(headingLevel, { id: id ? id + '-h' : undefined }, title) : null,
        hint ? h('div', { class: 'hint' }, hint) : null),
      actions ? h('div', { class: 'row' }, actions) : null) : null,
    h('div', { class: ['card-body', flush && 'flush'] }, ...body));
}

export function stat(value, labelText, note, testid) {
  return h('div', { class: 'card stat', 'data-testid': testid },
    h('div', { class: 'stat-value' }, String(value)),
    h('div', { class: 'stat-label' }, labelText),
    note ? h('div', { class: 'stat-note' }, note) : null);
}

export function empty(title, text) {
  return h('div', { class: 'empty', role: 'status' }, h('b', null, title), text || null);
}

export function link(section, param, query, text, props = {}) {
  return h('a', Object.assign({ href: href(section, param, query) }, props), text);
}

/* verbatim source material, attributed to the window that published it */
export function sourceQuote(owner, text, cite) {
  return owned(owner, 'figure', { class: 'source' },
    h('blockquote', { style: 'margin:0' }, text),
    cite ? h('figcaption', { class: 'source-cite' }, cite) : null);
}

/* A choice rendered as native radios inside a fieldset: arrow keys move
   between options, Space selects, and the legend names the question. */
export function choice({ name, legend, help, values, current, onPick, disabled, focusKey, testid, labels }) {
  const helpId = help ? `${name}-help` : undefined;
  /* a window that publishes its own control labels supplies them; the platform's
     own vocabulary is used otherwise */
  const text = v => (labels && labels[v] !== undefined ? labels[v] : label(v));
  return h('fieldset', { class: 'field', style: 'border:0;margin:0;padding:0', 'data-testid': testid,
                         'aria-describedby': helpId, disabled: !!disabled },
    h('legend', { class: 'label', style: 'padding:0;margin-bottom:5px' }, legend),
    h('div', { class: 'seg', role: 'radiogroup' },
      values.map(v => h('label', null,
        h('input', {
          type: 'radio', name, value: v, checked: current === v,
          'data-focus-key': `${focusKey || name}:${v}`, 'data-value': v,
          onChange: e => { if (e.target.checked) onPick(v); },
        }),
        h('span', null, text(v))))),
    help ? h('div', { class: 'help', id: helpId }, help) : null);
}

export function kv(pairs, variant) {
  return h('dl', { class: ['kv', variant] },
    pairs.filter(Boolean).flatMap(([k, v]) => [h('dt', null, k), h('dd', null, v)]));
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d)) return String(iso);
  return d.toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}
