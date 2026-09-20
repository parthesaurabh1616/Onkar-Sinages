/* =========================================================================
   revision.js (page) — W3's revision queue, over the learner's own record.

   Nothing here is computed by W1. The queue, its order, each item's state,
   priority parts, reasons, recommended action and needs-revision flag are
   W3's module's output (app/src/w3/revision.js). Current-affairs reminders
   are the learner's own marks, listed through W4's selector, and are shown
   apart because the engine schedules nothing for them.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';
import { revisionQueue, overview, stateOf } from '../core/domain.js';
import { card, empty, notice, revisionBadge, revisionLabel, label, fmtDate } from '../ui/components.js';
import { pageHead, itemHref, itemTitle, kindLabel, conceptName } from '../ui/parts.js';
import { ACTION_LABEL, needsBadge, priorityText, reasonsList, whyBlock, declarationLine, refusal }
  from '../ui/revision-view.js';
import { QUEUE_ORDER } from '../w3/revision.js';
import * as W4 from '../w4/ca.js';

function recorded(view) {
  const r = view.declaration && view.declaration.recorded;
  if (!r) return 'Nothing declared yet';
  const parts = [];
  if (r.confidence && r.confidence.value) parts.push(`Confidence ${label(r.confidence.value)}`);
  if (r.self_assessment && r.self_assessment.value) parts.push(`Self-assessment ${label(r.self_assessment.value)}`);
  if (r.self_report && r.self_report.value) parts.push(`Self-report ${label(r.self_report.value)}`);
  if (r.revision && r.revision.state !== 'NOT_SET') parts.push(`Revision ${label(r.revision.state)}`);
  return parts.join(' · ') || 'Nothing declared yet';
}

export async function render({ route, store }) {
  const spec = store.spec;
  const q = revisionQueue();
  const head = pageHead({ eyebrow: 'Learner', title: 'Revision',
    lede: 'What W3’s revision engine makes of your own declarations, in the engine’s order.' });

  if (q.refused) {
    return { title: 'Revision', crumbs: [['Revision']],
             node: h('div', null, head, refusal(q, 'the revision queue')) };
  }

  const states = spec.states;
  const f = route.query.state;
  const filter = f === 'NEEDS_REVISION' || states.includes(f) ? f : '';
  const rows = filter === 'NEEDS_REVISION' ? q.items.filter(v => v.needs_revision)
    : filter === 'NOT_ELIGIBLE' ? []
    : filter ? q.items.filter(v => v.state === filter) : q.items;
  const showApart = !filter || filter === 'NOT_ELIGIBLE';

  const tabs = h('nav', { class: 'tabs', style: 'margin:0;padding:0 12px', 'aria-label': 'Filter by revision state' },
    h('a', { href: href('revision'), 'aria-current': filter ? null : 'page' }, `All opened (${q.items.length + q.not_eligible.length})`),
    h('a', { href: href('revision', null, { state: 'NEEDS_REVISION' }), 'aria-current': filter === 'NEEDS_REVISION' ? 'page' : null,
             'data-state': 'NEEDS_REVISION' }, `Needs revision (${q.needs_revision.length})`),
    states.filter(st => q.counts_by_state[st]).map(st => h('a', {
      href: href('revision', null, { state: st }), 'aria-current': filter === st ? 'page' : null, 'data-state': st,
    }, `${revisionLabel(st)} (${q.counts_by_state[st]})`)));

  const list = rows.length ? h('ol', { class: 'list', 'data-testid': 'revision-list' }, rows.map(v => {
    const item = store.item(v.item_id);
    return h('li', { 'data-item': v.item_id, 'data-state': v.state, 'data-needs-revision': String(v.needs_revision) },
      h('div', { class: 'list-row', style: 'align-items:start' },
        h('div', { style: 'min-width:0' },
          h('div', { class: 'list-title' }, h('a', { href: itemHref(item) }, itemTitle(item))),
          h('div', { class: 'list-meta' }, kindLabel(item), ' · ', conceptName(item.concept), ' · ', recorded(v)),
          reasonsList(v, 'revision-reasons'),
          declarationLine(v),
          whyBlock(v)),
        h('div', { class: 'list-side', style: 'flex-direction:column;align-items:flex-end;gap:6px' },
          revisionBadge(v.state),
          needsBadge(v),
          h('span', { class: 'priority', 'data-priority': v.priority.total }, priorityText(v)),
          h('a', { class: v.needs_revision ? 'btn small' : 'btn small secondary', href: itemHref(item),
                   'data-action': v.recommended_action.code, title: v.recommended_action.meaning },
            ACTION_LABEL[v.recommended_action.code] || 'Open'))));
  })) : h('div', { class: 'card-body' }, q.items.length || q.not_eligible.length
    ? empty('No item in this state', 'Choose another filter above.')
    : empty('Nothing opened yet', 'Revision states appear after you open an item. Start from Study or the Syllabus.'));

  /* opened, but not revisable: W3 lists them apart, with their basis */
  const apart = showApart && q.not_eligible.length ? card({
    title: `Opened, not revision targets (${q.not_eligible.length})`, flush: true, testid: 'revision-not-eligible',
    hint: 'Listed apart by W3’s engine, which computes no priority for them',
  }, h('ol', { class: 'list' }, q.not_eligible.map(v => {
    const item = store.item(v.item_id);
    const rec = stateOf(item);
    const reminder = rec.revision && rec.revision.state !== 'NOT_SET' ? rec.revision.state : null;
    return h('li', { 'data-item': v.item_id, 'data-state': v.state },
      h('div', { class: 'list-row', style: 'align-items:start' },
        h('div', { style: 'min-width:0' },
          h('div', { class: 'list-title' }, h('a', { href: itemHref(item) }, itemTitle(item))),
          h('div', { class: 'list-meta' }, kindLabel(item), ' · ', conceptName(item.concept)),
          h('p', { class: 'list-meta', style: 'margin:6px 0 0' }, v.eligibility.basis || '')),
        h('div', { class: 'list-side', style: 'flex-direction:column;align-items:flex-end;gap:6px' },
          revisionBadge(v.state),
          reminder ? owned('W4', 'span', { class: 'pill', 'data-reminder': reminder }, W4.learnerView(rec).revision.label) : null,
          h('a', { class: 'btn small secondary', href: itemHref(item) }, 'Open'))));
  }))) : null;

  const refusals = q.refusals.length ? card({ title: `Refused by the engine (${q.refusals.length})`, testid: 'revision-refusals' },
    h('ul', { class: 'plain' }, q.refusals.map(v => h('li', { 'data-item': v.item_id },
      h('span', { class: 'mono' }, v.item_id || 'unknown item'), ' · ', owned('W3', 'span', null, v.reason))))) : null;

  /* current-affairs reminders: the learner's own marks, through W4's selector */
  let reminders = null;
  if (showApart && overview().ca_reminders) {
    const index = await store.caIndex(W4);
    const marks = W4.listRevisionMarks(index, id => stateOf(store.item(id)));
    reminders = card({ title: `Your current-affairs reminders (${marks.count})`, flush: true, testid: 'ca-reminders',
                       hint: 'Set by you; the revision engine schedules nothing for current affairs' },
      h('ol', { class: 'list' }, marks.rows.map(m => h('li', { 'data-item': m.id },
        h('a', { class: 'list-row', href: href('ca', m.id) },
          h('div', { style: 'min-width:0' },
            owned('W4', 'div', { class: 'list-title' }, m.title),
            h('div', { class: 'list-meta' }, conceptName(m.concept.id), ' · set ', fmtDate(m.set_at))),
          owned('W4', 'span', { class: 'pill' }, m.label))))),
      h('div', { class: 'card-foot' }, owned('W4', 'span', null, marks.note)));
  }

  const legend = card({ title: 'States', hint: 'W3’s published state machine', testid: 'revision-states' },
    h('div', { class: 'state-legend' }, states.filter(st => st !== 'NEW').map(st => h('div', { 'data-state': st },
      revisionBadge(st),
      h('span', { class: 'mono', 'data-count': st }, String(q.counts_by_state[st] || 0)),
      owned('W3', 'span', { class: 'muted' }, (spec.state_meanings || {})[st] || '')))),
    h('p', { class: 'small muted', style: 'margin:10px 0 0' },
      `${q.not_opened} items not yet opened are counted, not listed. W3’s engine holds them as new.`),
    h('div', { class: 'label', style: 'margin-top:12px' }, 'Order'),
    owned('W3', 'ol', { class: 'reasons' }, QUEUE_ORDER.map(o => h('li', null, o))));

  return {
    title: 'Revision',
    crumbs: [['Revision']],
    node: h('div', null, head,
      h('div', { class: 'split' },
        h('div', { class: 'stack' },
          notice('boundary', 'Meaning', 'A revision state reflects what you declared and how long ago. It says nothing about what you know.'),
          h('div', { class: 'row', 'data-testid': 'revision-summary' },
            h('span', { class: 'pill' }, h('b', null, String(q.needs_revision.length)), ' need revision'),
            h('span', { class: 'pill' }, h('b', null, String(q.items.length)), ' revision targets opened'),
            h('span', { class: 'pill' }, h('b', null, String(q.not_eligible.length)), ' opened, not targets')),
          card({ flush: true, testid: 'revision-queue' }, tabs, list,
            h('div', { class: 'card-foot' }, 'Engine ', owned('W3', 'span', { class: 'mono' }, `${q.engine} · spec ${q.spec_version}`))),
          apart, reminders, refusals),
        h('aside', { class: 'stack' }, legend))),
  };
}
