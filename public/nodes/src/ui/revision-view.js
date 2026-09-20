/* =========================================================================
   revision-view.js — renders W3's revision view. It computes nothing.

   Every value here is a field of the view app/src/w3/revision.js returns:
   state, needs_revision, recommended_action, priority parts in the engine's
   evaluation order, reasons, declaration, and W3's own answer to
   "Why is this item appearing in revision?". W3's words are attributed to W3.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { badge, revisionBadge, notice, label } from './components.js';
import { humanize } from './parts.js';

/* button text for W3's action codes; the meaning shown beside it is W3's */
export const ACTION_LABEL = Object.freeze({
  START: 'Start', CONTINUE: 'Continue', REVISE: 'Revise', NONE: 'Open',
});

export function needsBadge(view) {
  return view.needs_revision
    ? badge('Needs revision', 'stop', 'solid', 'W3’s engine flags this item for revision')
    : badge('Not flagged', 'quiet', 'dotted', 'W3’s engine flags nothing about this item');
}

export function priorityText(view) {
  return `Priority ${view.priority.total}`;
}

export function refusal(view, where = 'this item') {
  return notice('limit', 'Refused', `W3’s revision engine refused ${where}: `,
    owned('W3', 'span', null, view.reason));
}

export function reasonsList(view, testid) {
  return owned('W3', 'ul', { class: 'reasons', 'data-testid': testid },
    view.reasons.map(r => h('li', null, r)));
}

export function actionLine(view) {
  const a = view.recommended_action;
  return h('p', { class: 'small', style: 'margin:8px 0 0', 'data-testid': 'recommended-action', 'data-code': a.code },
    h('b', null, `Recommended: ${ACTION_LABEL[a.code] || a.code}`), ' · ',
    owned('W3', 'span', { class: 'muted' }, a.meaning));
}

/* the parts, in the order the engine evaluated them */
export function priorityParts(view) {
  if (!view.priority.parts.length) {
    return owned('W3', 'p', { class: 'small muted', style: 'margin:4px 0 0' }, view.priority.explanation);
  }
  return h('ul', { class: 'reasons' }, view.priority.parts.map(p =>
    h('li', { 'data-component': p.component },
      owned('W3', 'span', null, humanize(p.component)),
      ` +${p.contribution}`,
      p.count > 1 ? ` (${p.count} × ${p.weight})` : '',
      p.why ? [' · ', owned('W3', 'span', { class: 'muted' }, p.why)] : null)));
}

/* W3's question, answered in W3's words */
export function whyBlock(view) {
  const w = view.why;
  return h('details', { 'data-testid': 'why-in-revision' },
    h('summary', null, owned('W3', 'span', null, w.question)),
    h('div', { class: 'why' },
      h('div', { class: 'label' }, 'Priority'),
      priorityParts(view),
      w.text ? [h('div', { class: 'label', style: 'margin-top:8px' }, 'The engine’s own statement'),
                owned('W3', 'pre', { class: 'why-text' }, w.text)] : null));
}

export function declarationLine(view) {
  const d = view.declaration;
  if (!d) return null;
  return h('p', { class: 'small muted', style: 'margin:6px 0 0', 'data-testid': 'declaration-state', 'data-state': d.state },
    h('span', null, label(d.state)), ' · ', owned('W3', 'span', null, d.reason));
}

export function stateRow(view) {
  return h('div', { class: 'row' },
    h('span', { 'data-testid': 'signal-state', 'data-state': view.state }, revisionBadge(view.state)),
    needsBadge(view),
    h('span', { class: 'priority', 'data-testid': 'signal-priority' }, priorityText(view)));
}
