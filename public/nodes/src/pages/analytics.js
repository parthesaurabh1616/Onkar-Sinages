/* =========================================================================
   analytics.js — what the learner did. Never what the learner knows.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';
import { overview, activity, declarationTallies } from '../core/domain.js';
import { card, stat, empty, notice, revisionBadge, label } from '../ui/components.js';
import { pageHead, itemsOf, progressOf, cidOf, PUBLIC } from '../ui/parts.js';

const DAYS = 14;
const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export async function render({ store }) {
  const o = overview();
  const acts = activity();

  /* ---------------------------------------------------------------- activity over time */
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const days = [];
  for (let i = DAYS - 1; i >= 0; i -= 1) {
    const d = new Date(start);
    d.setDate(d.getDate() - i);
    days.push({ key: dayKey(d), d, n: 0 });
  }
  const byKey = new Map(days.map(x => [x.key, x]));
  for (const a of acts) {
    const x = byKey.get(dayKey(new Date(a.at)));
    if (x) x.n += 1;
  }
  const max = Math.max(1, ...days.map(x => x.n));
  const total = days.reduce((sum, x) => sum + x.n, 0);

  /* ---------------------------------------------------------------- declaration tallies */
  /* each counted only in the field its item's published kind registers, with a value from that vocabulary */
  const tally = declarationTallies();
  const classes = store.shell.declaration_classes;

  const stats = h('div', { class: 'stat-row', 'data-testid': 'analytics-stats' },
    stat(o.by_surface.STUDY.exposed, 'Study items opened', `of ${o.by_surface.STUDY.total}`, 'stat-opened'),
    PUBLIC ? null : stat(o.by_surface.CA.exposed, 'Current-affairs items opened', `of ${o.by_surface.CA.total}`, 'stat-ca-opened'),
    stat(o.responses, 'Responses written', 'Recall attempts and notes', 'stat-responses'),
    stat(o.confidence, 'Confidence declared', PUBLIC ? 'On recall items' : 'Before a reveal', 'stat-confidence'),
    PUBLIC ? null : stat(o.self_assessment, 'Self-assessments', 'Recall items, after the reveal', 'stat-self-assessment'),
    stat(o.self_report, 'Self-reports', 'Past questions, nothing to compare with', 'stat-self-report'),
    stat(o.revision_needed, 'Revision requested', 'By you, on study items', 'stat-revision-needed'),
    stat(o.due_or_uncertain, 'Needs revision', 'W3’s engine, evaluated now', 'stat-due'),
    PUBLIC ? null : stat(o.ca_reminders, 'Current-affairs reminders', 'Set by you; not scheduled', 'stat-ca-reminders'));

  const chart = card({ title: `Activity, last ${DAYS} days`, hint: `${total} recorded ${total === 1 ? 'action' : 'actions'}`,
                       testid: 'analytics-activity' },
    h('div', { class: 'bars', role: 'img', 'aria-label': `Recorded actions per day over the last ${DAYS} days, ${total} in total` },
      days.map(x => h('div', {
        class: ['bar', !x.n && 'zero'], title: `${x.key}: ${x.n}`, 'data-day': x.key, 'data-count': x.n,
        style: `height:${x.n ? Math.max(4, Math.round((x.n / max) * 100)) : 2}%`,
      }))),
    h('div', { class: 'bar-axis', 'aria-hidden': 'true' }, days.map(x => h('span', null, String(x.d.getDate())))),
    h('details', null, h('summary', null, 'Show as a table'),
      h('table', { class: 'data' },
        h('thead', null, h('tr', null, h('th', null, 'Day'), h('th', null, 'Actions'))),
        h('tbody', null, days.map(x => h('tr', null,
          h('td', null, x.d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })),
          h('td', { class: 'mono' }, String(x.n))))))),
    h('p', { class: 'small muted', style: 'margin:10px 0 0' },
      'Each item keeps the latest time of each kind of action, not every repeat, so a repeated action counts on its latest day only.'));

  const vocab = (title, note, cls, counts, testid) => h('div', { 'data-testid': testid },
    h('h3', null, title),
    h('p', { class: 'small muted' }, note),
    h('table', { class: 'data' }, h('tbody', null, (cls ? cls.values : []).map(v =>
      h('tr', { 'data-value': v }, h('td', null, label(v)), h('td', { class: 'mono' }, String(counts[v] || 0)))))));

  const decl = card({ title: 'Declarations', hint: 'Kept apart on purpose', testid: 'analytics-declarations' },
    h('div', { class: 'grid cols-2' },
      vocab('Self-assessment · recall items', PUBLIC
              ? 'Declared after the source passage is revealed. The public version does not reproduce the passage, so none is recorded.'
              : 'Declared after the source passage is revealed.',
            classes.RECALL, tally.self_assessment, 'decl-self-assessment'),
      vocab('Self-report · past questions', 'Nothing is revealed, and no answer exists to compare with.',
            classes.PYQ_READING, tally.self_report, 'decl-self-report')),
    h('p', { class: 'small muted', style: 'margin:10px 0 0' },
      'The two are never added together: only a recall declaration has a passage to compare with.'));

  const materialised = store.shell.syllabus.papers.filter(p => p.status === 'MATERIALISED');
  const unmaterialised = store.shell.syllabus.papers.filter(p => p.status !== 'MATERIALISED');
  const bySection = card({ title: 'By syllabus section', testid: 'analytics-sections', flush: true },
    h('div', { class: 'table-wrap' }, h('table', { class: 'data' },
      h('thead', null, h('tr', null, h('th', null, 'Section'), h('th', null, 'Concepts'), h('th', null, 'Study items'),
        h('th', null, 'Opened'), h('th', null, 'Declared'))),
      h('tbody', null, materialised.flatMap(p => p.sections).map(sec => {
        const cids = sec.concepts.map(cidOf).filter(c => store.shell.concepts[c]);
        const p = progressOf(cids.flatMap(c => itemsOf(c)));
        return h('tr', { 'data-section': sec.id },
          h('td', null, h('a', { href: href('syllabus', sec.id) }, `${sec.code} · `, owned('SYLLABUS', 'span', null, sec.internal_label || ''))),
          h('td', { class: 'mono' }, String(cids.length)), h('td', { class: 'mono' }, String(p.total)),
          h('td', { class: 'mono' }, String(p.opened)), h('td', { class: 'mono' }, String(p.declared)));
      })))),
    unmaterialised.length ? h('div', { class: 'card-foot' },
      `${unmaterialised.map(p => p.label).join(', ')} ${unmaterialised.length === 1 ? 'has' : 'have'} no concepts yet, so nothing is counted there.`) : null);

  const byState = o.revision && !o.revision.refused
    ? Object.entries(o.revision.counts_by_state).filter(([st, n]) => n && st !== 'NEW') : [];
  const engine = card({ title: 'Revision states now', hint: 'W3’s engine over opened items', testid: 'analytics-engine' },
    o.revision && o.revision.refused
      ? notice('limit', 'Refused', owned('W3', 'span', null, o.revision.reason))
      : byState.length
        ? h('div', { class: 'state-legend' }, byState.map(([st, n]) =>
            h('div', { 'data-state': st }, revisionBadge(st), h('span', { class: 'mono' }, String(n)), h('span', null))))
        : empty('No opened item yet'),
    h('a', { class: 'btn secondary small', style: 'margin-top:12px', href: href('revision') }, 'Open revision'));

  return {
    title: 'Analytics',
    crumbs: [['Analytics']],
    node: h('div', null,
      pageHead({ eyebrow: 'Learner', title: 'Analytics',
                 lede: 'A record of what you did on this device: items opened, declarations made, revision requested. It does not measure what you know.' }),
      h('div', { class: 'stack' },
        stats,
        h('div', { class: 'split' },
          h('div', { class: 'stack' }, chart, decl, bySection),
          h('aside', { class: 'stack' }, engine,
            notice('boundary', 'Scope', 'Only your own actions are counted. The platform holds no answer to check you against.'))))),
  };
}
