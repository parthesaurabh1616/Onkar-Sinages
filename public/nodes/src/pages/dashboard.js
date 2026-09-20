/* =========================================================================
   dashboard.js — the workspace's home, from the learner's own record.

   Every number here is counted from learner state or returned by W3's
   revision module. Nothing is estimated, predicted or graded: there is no
   accuracy, score, mastery, rank or percentile on this page, because the
   platform holds no answer to check a learner against.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';
import { overview, revisionQueue, activity, stateOf } from '../core/domain.js';
import { card, empty, notice, badge, revisionBadge, label, fmtDate, kv } from '../ui/components.js';
import { pageHead, itemHref, itemTitle, conceptName, kindLabel, itemsOf, progressOf, nextItem,
         orderedConcepts, daysToExam, EXAM, declared, PUBLIC } from '../ui/parts.js';
import { ACTION_LABEL, needsBadge } from '../ui/revision-view.js';

function row(it, meta, side) {
  if (!it) return null;
  return h('li', null, h('a', { class: 'list-row', href: itemHref(it), 'data-item': it.id },
    h('div', { style: 'min-width:0' },
      h('div', { class: 'list-title' }, itemTitle(it)),
      meta ? h('div', { class: 'list-meta' }, meta) : null),
    side ? h('div', { class: 'list-side' }, side) : null));
}

export async function render({ store }) {
  const s = store.shell;
  const o = overview();
  const acts = activity();
  const q = revisionQueue();
  const queue = q.refused ? [] : q.items;
  const concepts = orderedConcepts();
  const itemOf = id => s.items[id] || s.ca_items[id] || null;

  /* ---------------------------------------------------------------- today · study */
  const lastStudy = acts.find(a => a.item.surface === 'STUDY');
  const cid = lastStudy ? lastStudy.item.concept : concepts.find(c => itemsOf(c).length);
  const cItems = cid ? itemsOf(cid) : [];
  const cNext = nextItem(cItems);
  const cProg = progressOf(cItems);
  const upcoming = cItems.filter(it => it !== cNext && stateOf(it).exposure.state !== 'EXPOSED').slice(0, 3);

  const studyBlock = h('section', { class: 'today-block', 'data-testid': 'today-study', 'aria-labelledby': 'td-study' },
    h('h3', { id: 'td-study' }, 'Study', h('a', { class: 'small', href: href('study') }, 'All concepts')),
    cNext ? [
      h('p', { class: 'small muted' }, lastStudy ? 'Continue with the concept you studied last.'
                                                 : 'Nothing studied yet. The first concept in syllabus order is ready.'),
      h('div', { class: 'continue' },
        h('div', { style: 'min-width:0' },
          h('div', { class: 'list-title' }, conceptName(cid)),
          h('div', { class: 'list-meta' }, `${cProg.opened} of ${cProg.total} items opened · next is item ${cNext.n}`)),
        h('a', { class: 'btn', href: itemHref(cNext), 'data-testid': 'today-continue' }, lastStudy ? 'Continue' : 'Start')),
      upcoming.length ? h('ul', { class: 'list compact' },
        upcoming.map(it => row(it, `${kindLabel(it)} · item ${it.n}`, null))) : null,
    ] : empty('No study items', 'The read model publishes no practice items.'));

  /* ---------------------------------------------------------------- today · revision (W3) */
  const due = queue.filter(v => v.needs_revision).slice(0, 4);
  const revBlock = h('section', { class: 'today-block', 'data-testid': 'today-revision', 'aria-labelledby': 'td-rev' },
    h('h3', { id: 'td-rev' }, 'Revision', h('a', { class: 'small', href: href('revision') }, 'Open revision')),
    q.refused
      ? notice('limit', 'Refused', owned('W3', 'span', null, q.reason))
      : due.length
        ? h('ul', { class: 'list compact' }, due.map(v => row(itemOf(v.item_id), conceptName(v.concept), [revisionBadge(v.state)])))
        : h('p', { class: 'small muted' }, `W3’s engine flags nothing for revision. ${q.items.length} opened items are tracked; `
            + 'an item appears here once its state says it needs revision.'),
    o.ca_reminders ? h('p', { class: 'small muted', style: 'margin-top:8px', 'data-testid': 'today-ca-reminders' },
      `${o.ca_reminders} current-affairs ${o.ca_reminders === 1 ? 'reminder' : 'reminders'} you set. `,
      h('a', { href: href('revision') }, 'They are listed apart'), ', because the engine schedules none.') : null);

  /* ---------------------------------------------------------------- today · current affairs */
  const touched = new Set(acts.map(a => a.item.concept));
  const unopened = Object.values(s.ca_items).filter(c => stateOf(c).exposure.state !== 'EXPOSED');
  const near = unopened.filter(c => touched.has(c.concept));
  const caRows = (near.length ? near : unopened).slice(0, 3);
  const caBlock = PUBLIC ? null : h('section', { class: 'today-block', 'data-testid': 'today-ca', 'aria-labelledby': 'td-ca' },
    h('h3', { id: 'td-ca' }, 'Current affairs', h('a', { class: 'small', href: href('ca') }, 'All items')),
    h('p', { class: 'small muted' }, near.length ? 'Unopened items linked to concepts you have studied.'
                                                 : 'Unopened items. None is linked to a concept you have studied yet.'),
    caRows.length ? h('ul', { class: 'list compact' },
      caRows.map(c => row(c, conceptName(c.concept), [badge('Tier ' + c.authority_tier, 'warn', 'dashed')]))) : null,
    h('p', { class: 'small muted', style: 'margin:6px 0 0' }, 'Coaching material. Not usable as fact.'));

  /* ---------------------------------------------------------------- today · past questions */
  const pyqs = Object.values(s.items).filter(i => i.kind === 'PYQ_READING');
  const pyqBlock = h('section', { class: 'today-block', 'data-testid': 'today-pyq', 'aria-labelledby': 'td-pyq' },
    h('h3', { id: 'td-pyq' }, 'Past questions', h('a', { class: 'small', href: href('pyq') }, 'Browse')),
    h('p', { class: 'small muted' }, `${pyqs.length} questions carry a concept link W2 publishes as usable for study.`),
    h('ul', { class: 'list compact' }, pyqs.map(i => {
      const d = declared(i);
      return row(i, conceptName(i.concept), [badge(d ? label(d) : 'Not declared', d ? 'info' : 'quiet', d ? 'solid' : 'dotted')]);
    })),
    h('a', { class: 'small', href: href('pyq'), 'data-testid': 'today-pyq-browse' },
      `Browse all ${s.counts.pyq_questions.toLocaleString()} questions`));

  const today = card({ title: 'Today', testid: 'today', flush: true,
                       hint: new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) },
    h('div', { class: 'today' }, studyBlock, revBlock, caBlock, pyqBlock));

  /* ---------------------------------------------------------------- revision (W3) */
  const revision = card({ title: 'Revision', hint: 'W3’s revision engine, over your own declarations',
                          testid: 'dash-revision', flush: true,
                          actions: [h('a', { class: 'btn secondary small', href: href('revision') }, 'All states')] },
    q.refused ? h('div', { class: 'card-body' }, notice('limit', 'Refused', owned('W3', 'span', null, q.reason)))
      : queue.length ? h('ul', { class: 'list' }, queue.slice(0, 6).map(v => {
        const it = itemOf(v.item_id);
        return h('li', { 'data-item': v.item_id, 'data-state': v.state },
          h('div', { class: 'list-row', style: 'align-items:start' },
            h('div', { style: 'min-width:0' },
              h('div', { class: 'list-title' }, h('a', { href: itemHref(it) }, itemTitle(it))),
              h('div', { class: 'list-meta' }, kindLabel(it), ' · ', conceptName(v.concept)),
              owned('W3', 'div', { class: 'list-meta' }, v.reasons[0])),
            h('div', { class: 'list-side' },
              revisionBadge(v.state),
              needsBadge(v),
              h('span', { class: 'priority', title: 'Priority from W3’s engine' }, `Priority ${v.priority.total}`),
              h('a', { class: 'btn small secondary', href: itemHref(it), 'data-action': v.recommended_action.code,
                       title: v.recommended_action.meaning }, ACTION_LABEL[v.recommended_action.code] || 'Open'))));
      }))
      : h('div', { class: 'card-body' }, empty('Nothing opened yet', 'Revision states appear once you open an item.')),
    q.refused ? null : h('div', { class: 'card-foot' },
      `${q.items.length} opened · ${q.not_eligible.length} opened but not revision targets · ${q.not_opened} not yet opened`,
      ' · engine ', owned('W3', 'span', { class: 'mono' }, `${q.engine} spec ${q.spec_version}`)));

  /* ---------------------------------------------------------------- recent activity */
  const recent = card({ title: 'Recent activity', testid: 'dash-activity', flush: true },
    acts.length ? h('ul', { class: 'list' }, acts.slice(0, 8).map(a => h('li', null,
      h('a', { class: 'list-row', href: itemHref(a.item) },
        h('div', { style: 'min-width:0' },
          h('div', { class: 'list-title' }, itemTitle(a.item)),
          h('div', { class: 'list-meta' }, a.what, a.value ? ` · ${label(a.value)}` : '')),
        h('span', { class: 'mono muted' }, fmtDate(a.at))))))
      : h('div', { class: 'card-body' }, empty('No activity yet', 'Opening an item is the first thing recorded.')),
    acts.length ? h('div', { class: 'card-foot' }, 'Each item keeps the latest time of each kind of action.') : null);

  /* ---------------------------------------------------------------- side */
  const started = concepts.filter(c => progressOf(itemsOf(c)).opened > 0).length;
  const progress = card({ title: 'Study progress', hint: 'Your own actions on this device', testid: 'dash-progress' },
    kv([
      ['Study items opened', `${o.by_surface.STUDY.exposed} of ${o.by_surface.STUDY.total}`],
      ['Concepts started', `${started} of ${concepts.length}`],
      PUBLIC ? null : ['Current affairs opened', `${o.by_surface.CA.exposed} of ${o.by_surface.CA.total}`],
      ['Recall responses', String(o.responses)],
      ['Confidence declared', String(o.confidence)],
      PUBLIC ? null : ['Self-assessments', String(o.self_assessment)],
      ['Self-reports', String(o.self_report)],
      ['Needs revision (W3)', String(o.due_or_uncertain)],
      ['Revision requested by you', String(o.revision_needed)],
      PUBLIC ? null : ['Current-affairs reminders', String(o.ca_reminders)],
    ], 'tight'),
    h('p', { class: 'small muted', style: 'margin:10px 0 0' }, 'Counts of what you did. Nothing here grades what you know.'));

  const quick = card({ title: 'Quick access', testid: 'dash-quick' },
    h('div', { class: 'stack', style: 'gap:6px' },
      h('a', { class: 'btn', href: cNext ? itemHref(cNext) : href('study'), 'data-testid': 'quick-continue' }, 'Continue studying'),
      h('a', { class: 'btn secondary', href: href('syllabus'), 'data-testid': 'quick-syllabus' }, 'Syllabus'),
      h('a', { class: 'btn secondary', href: href('pyq'), 'data-testid': 'quick-pyq' }, 'Past questions'),
      PUBLIC ? h('a', { class: 'btn secondary', href: href('revision'), 'data-testid': 'quick-revision' }, 'Revision')
             : h('a', { class: 'btn secondary', href: href('ca'), 'data-testid': 'quick-ca' }, 'Current affairs')));

  /* the pages attribute every piece of material to the window that published it;
     this says, once, what those names mean */
  const WHO = [['W2', 'the question bank'], ['W3', 'the knowledge core and the revision engine'],
               ...(PUBLIC ? [] : [['W4', 'current affairs']]),
               ['W5', 'learning methods'], ['UPSC', 'the official syllabus']];
  const limits = card({ title: 'Known limits', hint: 'Stated, not hidden', testid: 'dash-limits' },
    h('ul', { class: 'plain' }, s.limitations.map(l => h('li', null,
      h('span', { class: 'pill', style: 'margin-right:6px' }, l.owner), l.text))),
    h('div', { class: 'who', 'data-testid': 'dash-who' },
      h('div', { class: 'label' }, 'Where material comes from'),
      h('ul', { class: 'plain' }, WHO.map(([who, what]) =>
        h('li', null, h('span', { class: 'pill', style: 'margin-right:6px' }, who), what)))));

  return {
    title: 'Dashboard',
    crumbs: [['Dashboard']],
    node: h('div', null,
      pageHead({ eyebrow: `CSE Prelims 2027 · ${daysToExam()} days to ${EXAM.label}`, title: 'Dashboard',
                 lede: 'Today’s study, revision and reading, drawn from what you have recorded on this device.' }),
      store.stale ? notice('limit', 'Stale', 'This build of the workspace was assembled from an older read model, '
        + 'so some pages may not match each other until it is rebuilt.') : null,
      h('div', { class: 'split' },
        h('div', { class: 'stack' }, today, revision, recent),
        h('aside', { class: 'stack', 'aria-label': 'Progress and shortcuts' }, progress, quick, limits))),
  };
}
