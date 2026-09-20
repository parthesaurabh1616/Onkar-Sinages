/* =========================================================================
   study.js (page) — the study loop.

   Recall item (a W3 knowledge statement):
     OPEN → RECALL → CONFIDENCE → REVEAL → DECLARE → REVISION SIGNAL → CONTINUE
   Past question (a W2 link published as usable for study):
     OPEN → READ + NOTES → DECLARE → REVISION SIGNAL → CONTINUE

   The source passage enters the page only when the learner asks for it. A
   past question reveals nothing, because no official answer exists. Every
   write goes through the declaration gate in core/domain.js, and the revision
   signal is W3's own view of the record as it now stands.

   THE PUBLIC VERSION (M010.7) reproduces neither the passage nor the question.
   A recall item keeps OPEN → RECALL → CONFIDENCE → REVISION SIGNAL, worked
   against the cited source; with no published passage the gate reveals
   nothing and takes no self-assessment, and the page says why. A past
   question keeps its whole loop, read from the paper it cites.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';
import { stateOf, signalOf, classFor, recordExposure, saveResponse, declareConfidence, reveal, declare,
         setRevisionState, activity } from '../core/domain.js';
import { card, empty, notice, badge, revisionBadge, classBadge, choice, sourceQuote, fmtDate }
  from '../ui/components.js';
import { pageHead, notFound, itemsOf, progressOf, nextItem, orderedConcepts, conceptName, stateGlyph,
         optionsList, declared, itemHref, itemTitle, kindLabel, paperMeta, PUBLIC, notReproduced, citation }
  from '../ui/parts.js';
import { stateRow, reasonsList, actionLine, whyBlock, declarationLine, refusal } from '../ui/revision-view.js';

/* the reason the last action was refused, shown for the visit it happened in */
let flash = null;

export async function render(ctx) {
  return ctx.route.param ? loop(ctx) : index(ctx);
}

/* ================================================================== #/study */
function index({ store }) {
  const s = store.shell;
  const last = activity().find(a => a.item.surface === 'STUDY');
  const groups = new Map();
  for (const cid of orderedConcepts()) {
    const key = s.concepts[cid].anchors[0] || '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(cid);
  }

  const cards = [...groups.entries()].map(([sylId, cids]) => {
    const found = sylId ? store.sectionOf(sylId) : null;
    const title = found
      ? [`${found.section.code} · `, owned('SYLLABUS', 'span', null, found.section.internal_label || '')]
      : 'Not anchored to a syllabus section';
    return card({ title, flush: true, testid: 'study-section-' + (sylId || 'none') },
      h('ul', { class: 'list' }, cids.map(cid => {
        const c = s.concepts[cid];
        const items = itemsOf(cid);
        const p = progressOf(items);
        const nx = nextItem(items);
        return h('li', { 'data-concept': cid }, h('div', { class: 'list-row' },
          h('div', { style: 'min-width:0' },
            h('a', { class: 'list-title', href: href('concept', cid) }, conceptName(cid)),
            h('div', { class: 'list-meta' },
              `${c.counts.recall_items} recall · ${c.counts.pyq_study} past ${c.counts.pyq_study === 1 ? 'question' : 'questions'}`
              + ` · ${p.opened} of ${p.total} opened · ${p.declared} declared`)),
          h('div', { class: 'list-side' }, nx
            ? h('a', { class: p.opened ? 'btn small' : 'btn small secondary', href: href('study', cid, { item: nx.id }) },
                p.opened ? 'Continue' : 'Start')
            : badge('No study items', 'quiet', 'dotted'))));
      })));
  });

  return {
    title: 'Study',
    crumbs: [['Study']],
    node: h('div', null,
      pageHead({ eyebrow: 'Study', title: 'Study',
                 lede: PUBLIC
                   ? 'Work through a concept one item at a time, with the cited source open beside you: recall what it establishes, then read the past questions linked to it.'
                   : 'Work through a concept one item at a time: recall a source passage, reveal it and compare; read the past questions linked to it.' }),
      h('div', { class: 'stack' },
        PUBLIC ? notReproduced(null, 'study-public') : null,
        last ? card({ title: 'Continue where you left off', testid: 'study-continue' },
          h('div', { class: 'continue' },
            h('div', { style: 'min-width:0' },
              h('div', { class: 'list-title' }, itemTitle(last.item)),
              h('div', { class: 'list-meta' }, kindLabel(last.item), ' · ', conceptName(last.item.concept),
                ` · ${last.what.toLowerCase()} ${fmtDate(last.at)}`)),
            h('a', { class: 'btn', href: itemHref(last.item), 'data-testid': 'study-continue-link' }, 'Continue'))) : null,
        ...cards)),
  };
}

/* ================================================================== #/study/<concept>?item= */
function step(n, id, title, sub, ...kids) {
  return h('section', { class: 'loop-section', 'aria-labelledby': id, 'data-step-section': id },
    h('h3', { id }, h('span', { class: 'n' }, String(n)), title, sub ? h('span', { class: 'sub' }, sub) : null),
    ...kids);
}

async function loop({ route, store, refresh }) {
  const cid = route.param;
  const sum = store.conceptSummary(cid);
  if (!sum) return notFound(`concept ${cid}`, ['All concepts', href('study')]);
  const d = await store.concept(cid);
  const items = d.practice.map(p => Object.assign({}, store.item(p.id), p));
  if (!items.length) {
    return { title: 'Study', nav: 'study', crumbs: [['Study', href('study')], [conceptName(cid)]],
             node: h('div', null, pageHead({ eyebrow: 'Study', title: sum.name, titleOwner: 'W3' }),
               empty('No study items', 'The read model publishes no practice item for this concept.')) };
  }

  /* an unknown item is reported, never silently replaced */
  let item = items.find(x => x.id === route.query.item);
  const unknownItem = route.query.item && !item ? route.query.item : null;
  if (!item) {
    item = nextItem(items);
    history.replaceState(null, '', href('study', cid, { item: item.id }));
  }
  if (!route.visit) route.visit = Math.random().toString(36).slice(2);
  if (flash && flash.visit !== route.visit) flash = null;
  recordExposure(item, route.visit);

  const S = stateOf(item);
  const cls = classFor(item);
  const sig = signalOf(item);
  const isRecall = item.kind === 'RECALL';
  const idx = items.indexOf(item);
  const prev = items[idx - 1] || null;
  const next = items[idx + 1] || null;
  const prog = progressOf(items);
  const act = result => {
    flash = result.ok ? null : { visit: route.visit, text: result.reason };
    refresh();
  };

  /* ---------------------------------------------------------------- steps */
  const steps = isRecall && PUBLIC ? [
    { key: 'open', label: 'Open', done: S.exposure.state === 'EXPOSED' },
    { key: 'recall', label: 'Recall', done: S.response.state === 'ATTEMPTED', optional: true },
    { key: 'confidence', label: 'Confidence', done: !!S.confidence.value, optional: true },
    { key: 'signal', label: 'Revision signal', done: false },
  ] : isRecall ? [
    { key: 'open', label: 'Open', done: S.exposure.state === 'EXPOSED' },
    { key: 'recall', label: 'Recall', done: S.response.state === 'ATTEMPTED', optional: true },
    { key: 'confidence', label: 'Confidence', done: !!S.confidence.value, optional: true },
    { key: 'reveal', label: 'Reveal', done: !!S.revealed },
    { key: 'declare', label: 'Declare', done: !!S.self_assessment.value },
    { key: 'signal', label: 'Revision signal', done: false },
  ] : [
    { key: 'open', label: 'Open and read', done: S.exposure.state === 'EXPOSED' },
    { key: 'notes', label: 'Notes', done: S.response.state === 'ATTEMPTED', optional: true },
    { key: 'declare', label: 'Declare', done: !!(S.self_report && S.self_report.value) },
    { key: 'signal', label: 'Revision signal', done: false },
  ];
  let lastDone = -1;
  steps.forEach((x, i) => { if (x.done) lastDone = i; });
  const current = Math.min(lastDone + 1, steps.length - 1);
  const stepBar = h('ol', { class: 'steps', style: `--steps:${steps.length}`, 'aria-label': 'Study loop', 'data-testid': 'study-steps' },
    steps.map((x, i) => h('li', { class: [x.done && 'done', x.optional && 'optional'], 'data-step': x.key,
                                  'aria-current': i === current ? 'step' : null }, x.label)));

  /* ---------------------------------------------------------------- body */
  let respEl;
  const responseField = (labelText, emptyHelp) => h('div', { class: 'field', style: 'margin-top:12px' },
    h('label', { for: 'resp' }, labelText),
    respEl = h('textarea', { id: 'resp', value: S.response.text || '', 'data-focus-key': 'resp' }),
    h('div', { class: 'row between' },
      h('span', { class: 'help' }, S.response.submitted_at
        ? `Saved ${fmtDate(S.response.submitted_at)}. Kept on this device and never graded.` : emptyHelp),
      h('button', { type: 'button', class: 'btn secondary small', 'data-focus-key': 'save-resp', 'data-testid': 'save-response',
                    onClick: () => act(saveResponse(item, respEl.value)) }, 'Save')));

  const sections = [];
  if (isRecall && PUBLIC) {
    const cite = citation(item.reveal || item.cue);
    sections.push(step(1, 'st-recall', 'Recall', 'from the cited source',
      h('p', { style: 'margin:0 0 8px' },
        'Open the cited source at this place and recall what it establishes. Write it in your own words if you like.'),
      h('div', { class: 'cue', 'data-testid': 'recall-cue' },
        h('div', { class: 'small muted' }, 'Where the passage sits'),
        cite ? h('div', { class: 'cue-head' }, cite) : h('div', { class: 'cue-head' }, 'No citation recorded')),
      h('div', { style: 'margin-top:10px' }, notReproduced(null, 'recall-not-reproduced')),
      responseField('Your recall, in your own words', 'Optional. Kept on this device and never graded.')));

    sections.push(step(2, 'st-conf', 'Confidence', 'a statement about you',
      choice({
        name: 'confidence', legend: 'How sure are you of what you recalled?', values: ['LOW', 'MEDIUM', 'HIGH'],
        current: S.confidence.value, disabled: !!S.revealed, testid: 'confidence',
        help: 'A statement about you, not about the source.',
        onPick: v => act(declareConfidence(item, v)),
      })));

    sections.push(step(3, 'st-source', 'Source passage and self-assessment', 'not in the public version',
      h('div', { 'data-testid': 'no-self-assessment' },
        notice('limit', 'Not recorded here',
          'A self-assessment compares your recall with the source passage. The public version does not reproduce '
          + 'the passage, so it reveals nothing and records no self-assessment for this item. Your recall notes, '
          + 'confidence and revision request are kept.'))));
  } else if (isRecall) {
    const cue = item.cue || {};
    sections.push(step(1, 'st-recall', 'Recall', 'from memory, before you look',
      h('p', { style: 'margin:0 0 8px' }, item.prompt || 'Recall what the source establishes here, then reveal and compare.'),
      cue.section_leaf
        ? h('div', { class: 'cue', 'data-testid': 'recall-cue' },
            h('div', { class: 'small muted' }, 'Where the passage sits'),
            owned('W3', 'div', { class: 'cue-head' }, cue.section_leaf),
            h('div', { class: 'small muted' }, owned('W3', 'span', null, cue.document_title || ''),
              cue.printed_page != null ? ` · p. ${cue.printed_page}` : ''))
        : notice('limit', 'No cue', 'W3 records no section heading for this passage, so the concept itself is the only cue.'),
      responseField('Your recall, in your own words', 'Optional. Kept on this device and never graded.')));

    const locked = !!S.revealed;
    sections.push(step(2, 'st-conf', 'Confidence', 'before the reveal',
      choice({
        name: 'confidence', legend: 'How sure are you of what you recalled?', values: ['LOW', 'MEDIUM', 'HIGH'],
        current: S.confidence.value, disabled: locked, testid: 'confidence',
        help: !locked ? 'A statement about you, not about the source.'
          : S.confidence.value ? 'Declared before the reveal, and kept as declared.'
          : 'The passage was revealed before a confidence was declared. The learner record keeps one reveal per item, so a confidence can no longer be declared before it.',
        onPick: v => act(declareConfidence(item, v)),
      })));

    sections.push(step(3, 'st-reveal', 'Reveal the source', null,
      S.revealed && item.reveal
        ? h('div', { 'data-testid': 'revealed-source', 'data-focus-key': 'reveal', tabindex: '-1' },
            h('div', { class: 'small muted', style: 'margin-bottom:4px' }, 'What the source establishes'),
            owned('W3', 'p', { class: 'statement', style: 'margin:0' }, item.reveal.statement),
            sourceQuote('W3', item.reveal.evidence,
              [item.reveal.document_title || item.reveal.document_id,
               item.reveal.printed_page != null ? `p. ${item.reveal.printed_page}` : null,
               item.reveal.block_id].filter(Boolean).join(' · ')),
            h('div', { class: 'row', style: 'margin-top:8px' }, classBadge(item.reveal.information_class)))
        : h('div', { class: 'reveal-gate' },
            h('p', { style: 'margin:0 0 10px' }, 'The passage stays hidden until you ask for it.'),
            h('button', { type: 'button', class: 'btn', 'data-focus-key': 'reveal', 'data-testid': 'reveal-button',
                          onClick: () => act(reveal(item)) }, 'Reveal the source passage'))));

    sections.push(step(4, 'st-declare', 'Declare', 'after the reveal',
      cls ? choice({
        name: 'self_assessment', legend: 'Compare your recall with the passage', values: cls.values,
        current: S.self_assessment.value, disabled: !S.revealed, testid: 'declare',
        help: S.revealed ? 'Your own comparison. The platform does not check it.'
                         : 'Opens once the passage is revealed, so there is something to compare with.',
        onPick: v => act(declare(item, v)),
      }) : notice('boundary', 'No declaration', `No declaration is registered for items of kind ${item.kind}.`)));
  } else {
    const qn = item.question || {};
    const link = (d.pyq.study || []).find(x => x.question_id === item.target_id) || {};
    sections.push(step(1, 'st-read', 'Read the question', PUBLIC ? 'in the paper it cites' : null,
      h('p', { style: 'margin:0 0 8px' }, PUBLIC
        ? 'Find this question in the paper named below, read it, and name the idea it is testing.'
        : item.prompt || 'Read the question and name the idea it is testing.'),
      h('div', { class: 'question', style: 'padding:0' },
        h('div', { class: 'q-meta' }, paperMeta(qn, `Q${qn.number != null ? qn.number : '?'}`)),
        PUBLIC ? h('div', { style: 'margin-top:8px' }, notReproduced(null, 'question-not-reproduced')) : null,
        PUBLIC ? null : owned('W2', 'p', { class: 'statement', style: 'margin:6px 0 0' }, qn.stem),
        PUBLIC ? null : optionsList(qn.options)),
      h('div', { class: 'row', style: 'margin-top:10px' },
        h('a', { class: 'btn ghost small', href: href('pyq', item.target_id), 'data-testid': 'pyq-detail-link' },
          'Source and availability of this question')),
      h('div', { style: 'margin-top:12px' }, notice('boundary', 'No answer',
        'No official UPSC answer exists for this question. Nothing is revealed and nothing is checked.')),
      link.caveat ? h('div', { style: 'margin-top:8px' }, notice('info', 'W2 note', owned('W2', 'span', null, link.caveat))) : null,
      responseField('Your notes on this question', 'Optional. Kept on this device and never graded.')));

    sections.push(step(2, 'st-declare', 'Declare', 'how it read to you',
      cls ? choice({
        name: 'self_report', legend: 'How did this question read to you?', values: cls.values,
        current: S.self_report && S.self_report.value, testid: 'declare',
        help: 'A report about recognition. There is no answer to compare it with.',
        onPick: v => act(declare(item, v)),
      }) : notice('boundary', 'No declaration', `No declaration is registered for items of kind ${item.kind}.`)));
  }

  /* ---------------------------------------------------------------- revision signal (W3) */
  let signalBody;
  if (sig.refused) {
    signalBody = h('div', { 'data-testid': 'revision-signal' }, refusal(sig));
  } else if (!sig.eligibility.eligible) {
    signalBody = h('div', { 'data-testid': 'revision-signal' },
      h('span', { 'data-testid': 'signal-state', 'data-state': sig.state }, revisionBadge(sig.state)),
      h('p', { class: 'small muted', style: 'margin:8px 0 0' }, sig.eligibility.basis || ''));
  } else {
    signalBody = h('div', { 'data-testid': 'revision-signal' },
      stateRow(sig),
      sig.state_meaning ? owned('W3', 'p', { class: 'small muted', style: 'margin:8px 0 0' }, sig.state_meaning) : null,
      reasonsList(sig, 'signal-reasons'),
      actionLine(sig),
      declarationLine(sig),
      whyBlock(sig),
      h('div', { style: 'margin-top:12px' }, choice({
        name: 'revision', legend: 'Your revision request', values: ['NEEDED', 'COMPLETE', 'UNRESOLVED'],
        current: S.revision.state === 'NOT_SET' ? null : S.revision.state, testid: 'revision-request',
        help: 'Your own bookkeeping. W3’s engine reads it.',
        onPick: v => act(setRevisionState(item, v)),
      })),
      h('p', { class: 'small muted', style: 'margin:10px 0 0' },
        'A revision state reflects what you declared and how long ago. It says nothing about what you know.'));
  }
  sections.push(step(isRecall ? (PUBLIC ? 4 : 5) : 3, 'st-signal', 'Revision signal', 'from W3’s revision engine', signalBody));

  /* ---------------------------------------------------------------- continue */
  const cont = h('div', { class: 'card-foot row between', 'data-testid': 'continue' },
    prev ? h('a', { class: 'btn ghost small', href: href('study', cid, { item: prev.id }), 'data-testid': 'prev-item' }, '← Previous item')
         : h('span', null),
    h('span', { class: 'row' },
      h('a', { class: 'btn secondary small', href: href('concept', cid) }, 'Back to the concept'),
      next ? h('a', { class: 'btn small', href: href('study', cid, { item: next.id }), 'data-testid': 'next-item' }, 'Next item →')
           : h('a', { class: 'btn small', href: href('revision'), 'data-testid': 'next-item' }, 'Last item · open revision')));

  const itemCard = h('section', { class: 'card', 'data-testid': 'study-item', 'data-item': item.id, 'data-kind': item.kind,
                                  'aria-labelledby': 'item-h' },
    h('div', { class: 'card-head' },
      h('div', null,
        h('h2', { id: 'item-h' }, `${isRecall ? 'Recall' : 'Past question'} · item ${idx + 1} of ${items.length}`),
        h('div', { class: 'hint' }, `Opened ${S.exposure.count} ${S.exposure.count === 1 ? 'time' : 'times'} · `
          + (item.revision_eligible ? 'a revision target' : 'not a revision target'))),
      h('div', { class: 'row' }, isRecall ? classBadge(item.information_class) : badge('No official answer', 'quiet', 'dotted'))),
    flash ? h('div', { class: 'card-body flash', role: 'alert', style: 'padding-bottom:0' },
      notice('limit', 'Not recorded', flash.text)) : null,
    sections, cont);

  /* ---------------------------------------------------------------- side */
  const navCard = card({ title: 'Items in this concept', hint: `${prog.opened} of ${items.length} opened · ${prog.declared} declared`,
                         flush: true, testid: 'item-nav' },
    h('ol', { class: 'item-nav' }, items.map((x, i) => h('li', null,
      h('a', { href: href('study', cid, { item: x.id }), 'aria-current': x.id === item.id ? 'true' : null, 'data-item': x.id },
        h('span', { class: 'n' }, String(i + 1)),
        h('span', { style: 'min-width:0' },
          h('span', { style: 'display:block' }, itemTitle(x)),
          h('span', { class: 'small muted', style: 'display:flex;gap:6px;align-items:center' }, stateGlyph(x), kindLabel(x))))))));

  const conceptCard = card({ title: 'Concept', testid: 'study-concept' },
    h('a', { class: 'list-title', href: href('concept', cid) }, conceptName(cid)),
    h('p', { class: 'small muted', style: 'margin:6px 0 0' }, PUBLIC
      ? 'Its statements, relationships, sources, past questions and methods.'
      : 'Its statements, relationships, sources, past questions, current affairs and methods.'));

  return {
    title: `${sum.name} · Study`,
    nav: 'study',
    crumbs: [['Study', href('study')], [conceptName(cid), href('concept', cid)], [`Item ${idx + 1}`]],
    node: h('div', null,
      pageHead({ eyebrow: 'Study', title: sum.name, titleOwner: 'W3' }),
      unknownItem ? h('div', { style: 'margin-bottom:12px', 'data-testid': 'unknown-item' },
        notice('limit', 'Not found', 'No study item ', owned('LEARNER', 'span', { class: 'mono' }, unknownItem),
          ' is published for this concept. The next item to study is shown instead.')) : null,
      stepBar,
      h('div', { class: 'split' },
        h('div', { class: 'stack' }, itemCard),
        h('aside', { class: 'stack sticky', 'aria-label': 'Items in this concept' }, navCard, conceptCard))),
  };
}
