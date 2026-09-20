/* =========================================================================
   pyq.js (page) — the question corpus, for reading, through W2's selector.

   W2's adapter (app/src/w2/pyq.js) supplies what the lean shard cannot:
     authorityOf()     which publisher's text this is, and at which tier
     paperFamilyOf()   GS-I or CSAT, from W2's published structure rule
     getPYQ()          one question, with its twin where W2's identity data
                       resolves two rows to the same printed question
     answerOf()        always unavailable, with the reason

   AUTHORITY IS NOT AVAILABILITY. Who printed the text (tier, publisher, role)
   and what the application does with it (lifecycle status, trust level,
   answer unavailable, study link) are separate panels.

   A PAPER IS TWO FACTS (M010.4). The family (GS-I or CSAT) comes from W2's
   rule and is what the filter uses. The paper code is shown exactly as W2
   records it (GS-1, GS1, GS-1-PAPER ...), labelled as recorded, and never
   rewritten into the family.

   AVAILABILITY LISTS WHAT THIS APPLICATION DOES (M010.4). W2 permits more
   uses than the application performs. A permission is not a feature, so only
   the uses carried out here are listed, each only while W2 permits it.

   Twins are labelled, never merged: both canonical rows stay, each says the
   other prints the same question, in W2's own words.

   THE PUBLIC VERSION (M010.7) does not reproduce the question text or its
   options. Everything else W2 publishes about a question stays: year, paper
   family and recorded code, number, identity and twin, authority, lifecycle,
   the concept it is linked to and the study item it feeds. The filter by
   words in the question goes with the text; the rest of the browser remains.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href, go } from '../core/router.js';
import { card, empty, notice, badge, statusBadge, tierBadge, kv } from '../ui/components.js';
import { pageHead, notFound, conceptName, itemHref, optionsList, norm, declared, humanize, PUBLIC, notReproduced }
  from '../ui/parts.js';
import * as W2 from '../w2/pyq.js';

const PER_PAGE = 20;

export async function render(ctx) {
  return ctx.route.param ? detail(ctx) : index(ctx);
}

/* the tier, publisher and role W2's namespace contract gives this question */
function authorityBadge(q) {
  const a = W2.authorityOf(q);
  if (!a) return badge('Source not recorded', 'quiet', 'dotted');
  return owned('W2', 'span', {
    class: ['badge', a.tier === 1 ? 'ok' : 'warn', a.tier === 1 ? 'solid' : 'dashed'],
    'data-tier': a.tier, title: a.basis,
  }, `Tier ${a.tier} · ${a.publisher || humanize(a.role)}`);
}

function questionMeta(q) {
  const family = W2.paperFamilyOf(q);
  const num = q.number != null ? `Q${q.number}` : `source Q${q.source_number}`;
  return { family, num };
}

/* the family, by W2's rule; the recorded spelling travels beside it, untouched */
function familySpan(family) {
  return h('span', { 'data-paper-family': family || '' }, family || 'Paper not recognised');
}

/* the uses of a question this application carries out, each listed only while W2 permits it */
function usesHere(v, practice) {
  const permitted = new Set(v.permissions.permitted);
  return [
    ['QUESTION_DISPLAY', 'Shows the question and its options', !PUBLIC],
    ['CONCEPT_EXPOSURE', 'Lists it on its concept’s page', !!v.study_concept],
    ['READING_PRACTICE', 'Offers it as a reading item in Study', !!practice],
  ].filter(([use, , done]) => done && permitted.has(use));
}

/* ================================================================== #/pyq */
async function index({ route, store }) {
  const shard = await store.pyq();
  const idx = await store.pyqIndex(W2);
  const q = route.query;
  const f = {
    year: q.year || '', family: q.family || '', linked: q.linked === '1' ? '1' : '', text: (q.text || '').trim(),
  };

  let rows = shard.questions;
  if (f.year) rows = rows.filter(r => r.year === f.year);
  if (f.family) rows = rows.filter(r => W2.paperFamilyOf(r) === f.family);
  if (f.linked) rows = rows.filter(r => r.study_concept);
  if (f.text && PUBLIC) f.text = '';
  if (f.text) {
    const n = norm(f.text);
    rows = rows.filter(r => norm(r.stem + ' ' + Object.values(r.options || {}).join(' ')).includes(n));
  }
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, parseInt(q.page, 10) || 1));
  const shown = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const set = patch => go('pyq', null, Object.assign({}, f, { page: '' }, patch));

  const years = store.shell.pyq_facets.years;
  const families = [...new Set(shard.questions.map(r => W2.paperFamilyOf(r)).filter(Boolean))].sort();
  const tiers = {};
  for (const r of shard.questions) {
    const a = W2.authorityOf(r);
    if (a) tiers[a.tier] = (tiers[a.tier] || 0) + 1;
  }
  const tierLine = Object.entries(tiers).sort()
    .map(([t, n]) => `${n.toLocaleString()} at Tier ${t}`).join(', ');

  const filters = h('form', {
    class: 'filters', role: 'search', 'aria-label': 'Filter questions',
    onSubmit: e => { e.preventDefault(); set({ text: e.target.elements.text.value.trim() }); },
  },
    h('div', { class: 'field' }, h('label', { for: 'f-year' }, 'Year'),
      h('select', { id: 'f-year', 'data-testid': 'filter-year', value: f.year, onChange: e => set({ year: e.target.value }) },
        h('option', { value: '' }, 'All years'),
        years.slice().reverse().map(y => h('option', { value: y }, y)))),
    h('div', { class: 'field' }, h('label', { for: 'f-family' }, 'Paper'),
      h('select', { id: 'f-family', 'data-testid': 'filter-family', value: f.family, onChange: e => set({ family: e.target.value }) },
        h('option', { value: '' }, 'Both papers'),
        families.map(x => h('option', { value: x }, x)))),
    PUBLIC ? null : h('div', { class: 'field', style: 'flex:1 1 220px' }, h('label', { for: 'f-text' }, 'Words in the question'),
      h('input', { id: 'f-text', name: 'text', type: 'search', value: f.text, 'data-testid': 'filter-text' })),
    h('label', { class: 'checkbox' },
      h('input', { type: 'checkbox', checked: !!f.linked, 'data-testid': 'filter-linked',
                   onChange: e => set({ linked: e.target.checked ? '1' : '' }) }),
      'Linked to a concept for study'),
    h('button', { class: 'btn secondary', type: 'submit' }, 'Apply'),
    (f.year || f.family || f.linked || f.text) ? h('a', { class: 'btn ghost', href: href('pyq') }, 'Clear') : null);

  const list = shown.length ? h('ol', { class: 'list', 'data-testid': 'pyq-list' }, shown.map(r => {
    const view = W2.getPYQ(idx, r.id);
    const { family, num } = questionMeta(r);
    const practice = r.study_concept ? store.item('PRACTICE:pyq:' + r.id) : null;
    const twin = view && (view.twin.official || view.twin.compilation);
    return h('li', { class: 'question', 'data-question': r.id, 'data-family': family || '' },
      h('div', { class: 'row between' },
        h('span', { class: 'q-meta' }, `${r.year} · `, familySpan(family), ` · ${num}`,
          h('span', { class: 'pill', style: 'margin-left:8px', 'data-paper-recorded': r.paper },
            'as recorded: ', owned('W2', 'span', null, r.paper))),
        h('span', { class: 'row' },
          authorityBadge(r),
          statusBadge(r.status),
          badge('No official answer', 'quiet', 'dotted'),
          r.study_concept ? badge('Linked for study', 'info') : null)),
      PUBLIC ? null : owned('W2', 'p', { class: 'statement', style: 'margin:8px 0 0' }, r.stem),
      PUBLIC ? null : optionsList(r.options),
      twin ? h('p', { class: 'small muted', style: 'margin:8px 0 0', 'data-testid': 'pyq-twin' },
        'The same printed question also appears in this corpus as ',
        h('a', { href: href('pyq', twin) }, twin === view.twin.official ? 'the official UPSC paper' : 'a compilation copy'), '.') : null,
      h('div', { class: 'row between', style: 'margin-top:10px' },
        h('a', { class: 'btn ghost small', href: href('pyq', r.id), 'data-testid': 'pyq-open' }, 'Source and availability'),
        practice ? h('span', { class: 'row' },
          h('span', { class: 'small' }, 'Concept: ', h('a', { href: href('concept', r.study_concept) }, conceptName(r.study_concept))),
          h('a', { class: 'btn small', href: itemHref(practice), 'data-testid': 'pyq-study' },
            declared(practice) ? 'Study it again' : 'Study this question')) : null));
  })) : h('div', { class: 'card-body' }, empty('No question matches', 'Change or clear the filters.'));

  const pageLink = (n, text) => h('a', {
    class: 'btn secondary small', href: href('pyq', null, Object.assign({}, f, { page: n })),
    'aria-disabled': (n < 1 || n > pages) ? 'true' : null, tabindex: (n < 1 || n > pages) ? '-1' : null,
    onClick: (n < 1 || n > pages) ? (e => e.preventDefault()) : null,
  }, text);

  return {
    title: 'PYQs',
    crumbs: [['PYQs']],
    node: h('div', null,
      pageHead({ eyebrow: 'Material', title: 'Previous-year questions',
                 lede: `${shard.questions.length.toLocaleString()} questions from UPSC CSE Prelims ${years[0]}–${years[years.length - 1]}: `
                   + (PUBLIC
                     ? `${tierLine}. Each is identified by year, paper and number; filter them and study the ones linked to a concept.`
                     : `${tierLine}. Read and filter them; study the ones linked to a concept.`) }),
      h('div', { class: 'stack' },
        PUBLIC ? notReproduced(null, 'pyq-public') : null,
        notice('boundary', 'No answers',
          'No official UPSC answer exists anywhere in this corpus. No question shows one, and nothing you do here is checked.'),
        notice('info', 'Two papers, several spellings',
          `The paper filter uses W2’s families, ${families.join(' and ')}. Each question also shows the paper code exactly as W2 records it, `
          + `and ${idx.officialTwin.size} compilation questions carry a note where W2 resolved them to the same printed question as an official one.`),
        card({ flush: true, testid: 'pyq-browser' }, filters, list,
          h('nav', { class: 'pager', 'aria-label': 'Question pages' },
            h('span', { class: 'small muted', 'data-testid': 'pyq-range' }, rows.length
              ? `${((page - 1) * PER_PAGE + 1).toLocaleString()}–${Math.min(page * PER_PAGE, rows.length).toLocaleString()} of ${rows.length.toLocaleString()}`
              : 'No questions'),
            h('span', { class: 'row' }, pageLink(page - 1, 'Previous'),
              h('span', { class: 'small muted' }, `Page ${page} of ${pages}`),
              pageLink(page + 1, 'Next')))))),
  };
}

/* ================================================================== #/pyq/<id> */
async function detail({ route, store }) {
  await store.pyq();
  const idx = await store.pyqIndex(W2);
  const v = W2.getPYQ(idx, route.param);
  if (!v) return notFound(`question ${route.param}`, ['All questions', href('pyq')]);
  const a = v.authority;
  const practice = v.study_concept ? store.item('PRACTICE:pyq:' + v.id) : null;
  const twin = v.twin.official || v.twin.compilation;
  const num = v.number != null ? `Q${v.number}` : `source Q${v.source_number}`;
  const family = v.paper.family;

  const question = card({ testid: 'pyq-question' },
    h('div', { class: 'q-meta' }, `${v.year} · `, familySpan(family), ` · ${num}`),
    PUBLIC ? h('div', { style: 'margin-top:10px' }, notReproduced(null, 'question-not-reproduced')) : null,
    PUBLIC ? null : owned('W2', 'p', { class: 'statement', style: 'margin:8px 0 0' }, v.stem),
    PUBLIC ? null : optionsList(v.options),
    h('div', { style: 'margin-top:12px' }, kv([
      ['Paper family', h('span', { 'data-testid': 'pyq-paper-family' }, family || 'Not recognised by W2’s rule')],
      ['Paper as recorded', owned('W2', 'span', { 'data-testid': 'pyq-paper-recorded' }, v.paper.as_recorded)],
    ])),
    h('div', { style: 'margin-top:12px' }, notice('boundary', 'No answer', owned('W2', 'span', null, v.answer.reason))));

  const authority = card({ title: 'Source authority', hint: 'Who printed this text', testid: 'pyq-authority' },
    kv([
      ['Tier', tierBadge(a.tier)],
      ['Publisher', owned('W2', 'span', null, a.publisher || 'No identifiable publisher')],
      ['Role', owned('W2', 'span', null, humanize(a.role))],
      ['Applies to', owned('W2', 'span', null, a.applies_to)],
      ['Answer authority', a.is_answer_authority ? 'Yes' : 'No'],
    ]),
    owned('W2', 'p', { class: 'small muted', style: 'margin:10px 0 0' }, a.basis));

  const availability = card({ title: 'Availability', hint: 'What this application does with it', testid: 'pyq-availability' },
    kv([
      ['Lifecycle status', statusBadge(v.lifecycle.status)],
      ['Trust level', owned('W2', 'span', null, humanize(v.lifecycle.trust_level))],
      ['Structural defects', String(v.lifecycle.structural_defects)],
      ['Official number', v.number != null ? `Q${v.number}` : owned('W2', 'span', null, humanize(v.number_status))],
      ['Answer', 'Not available'],
    ]),
    h('ul', { class: 'lines', style: 'margin-top:10px', 'data-testid': 'pyq-uses' },
      usesHere(v, practice).map(([use, text]) => h('li', { 'data-use': use }, text))),
    usesHere(v, practice).length ? null : h('p', { class: 'small muted', style: 'margin:10px 0 0' },
      'This application carries out none of the uses W2 permits for this question here: '
      + 'the public version identifies it, and does not reproduce it.'));

  const twinCard = twin ? card({ title: 'The same printed question', testid: 'pyq-twin-card' },
    h('p', { style: 'margin:0 0 8px' }, 'This corpus holds ',
      h('a', { href: href('pyq', twin), 'data-testid': 'pyq-twin-link' },
        v.twin.official ? 'an official UPSC copy of this question' : 'a compilation copy of this question'), '.'),
    owned('W2', 'p', { class: 'small muted', style: 'margin:0' }, v.twin.basis)) : null;

  const study = card({ title: 'Study', testid: 'pyq-study-card' },
    practice
      ? [h('p', { style: 'margin:0 0 10px' }, 'W2 publishes a link from this question to ',
          h('a', { href: href('concept', v.study_concept) }, conceptName(v.study_concept)), ' as usable for study.'),
         h('a', { class: 'btn', href: itemHref(practice), 'data-testid': 'pyq-study' }, 'Study this question')]
      : h('p', { class: 'small muted', style: 'margin:0' },
          'No concept link for this question is published as usable for study, so it is here to read.'));

  return {
    title: `${v.year} ${family || ''} ${num}`.trim(),
    nav: 'pyq',
    crumbs: [['PYQs', href('pyq')], [`${v.year} · ${num}`]],
    node: h('div', null,
      pageHead({
        eyebrow: 'Past question', title: `${v.year} · ${family || 'Paper not recognised'} · ${num}`,
        badges: [authorityBadge({ ns: v.namespace }), statusBadge(v.lifecycle.status),
                 badge('No official answer', 'quiet', 'dotted'),
                 h('span', { class: 'pill', 'data-paper-recorded': v.paper.as_recorded },
                   'as recorded: ', owned('W2', 'span', null, v.paper.as_recorded))],
      }),
      h('div', { class: 'split' },
        h('div', { class: 'stack' }, question, twinCard),
        /* the study action leads when there is one; otherwise provenance does */
        h('aside', { class: 'stack' }, ...(practice ? [study, authority, availability]
                                                    : [authority, availability, study])))),
  };
}
