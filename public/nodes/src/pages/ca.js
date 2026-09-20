/* =========================================================================
   ca.js (page) — current affairs, through W4's own selector.

   Every view model on this page is W4's (app/src/w4/ca.js): the index, the
   item, its linked concept, its event, its source, its verification, the
   learner panel and the revision action. This page lays them out and writes
   learner state through the domain layer; it derives nothing about the
   material itself.

   PROVENANCE IS NOT VERIFICATION. W4's rule, kept structurally: `source`
   (provider, source kind, tier, document, PDF pages) and `verification`
   (status, usable as fact, corroboration, review) are separate panels, and
   neither carries the other's fields.

   REVISION. The engine schedules nothing for current-affairs items; W3's
   module returns NOT_ELIGIBLE for them. A learner's mark is a reminder they
   set for themselves, and the same words say so here, on the revision page
   and on the dashboard.

   THE PUBLIC VERSION (M010.7) carries no current affairs at all: the export
   publishes no current-affairs shard and no current-affairs item, so there
   is nothing here to select, list or open. W4's own system is untouched in
   the private workspace. This address stays a route rather than a dead link:
   it says where the material is, and offers no way in.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href, go } from '../core/router.js';
import { stateOf, signalOf, recordExposure, saveResponse, setRevisionState } from '../core/domain.js';
import { card, empty, notice, badge, tierBadge, kv, fmtDate, choice } from '../ui/components.js';
import { pageHead, notFound, conceptName, stateGlyph, PUBLIC, caPrivate } from '../ui/parts.js';
import * as W4 from '../w4/ca.js';

const PER_PAGE = 25;

export async function render(ctx) {
  if (PUBLIC) return privateOnly();
  return ctx.route.param ? detail(ctx) : index(ctx);
}

/* ================================================================== #/ca and #/ca/<item>, public version */
function privateOnly() {
  return {
    title: 'Current Affairs',
    crumbs: [['Current Affairs']],
    node: h('div', null,
      pageHead({ eyebrow: 'Material', title: 'Current affairs',
                 lede: 'Current affairs are not part of the public version of this workspace.' }),
      h('div', { class: 'stack' },
        caPrivate(),
        h('div', { class: 'row' },
          h('a', { class: 'btn secondary', href: href('dashboard') }, 'Back to the dashboard'),
          h('a', { class: 'btn ghost', href: href('syllabus') }, 'Open the syllabus')))),
  };
}

/* ================================================================== #/ca */
async function index({ route, store }) {
  const caIndex = await store.caIndex(W4);
  const q = route.query;
  const f = { concept: q.concept || '', provider: q.provider || '', text: (q.text || '').trim() };
  const view = W4.listCA(caIndex, Object.assign({ perPage: PER_PAGE, page: q.page }, f));
  const set = patch => go('ca', null, Object.assign({}, f, { page: '' }, patch));
  const s = view.summary;

  const filters = h('form', { class: 'filters', role: 'search', 'aria-label': 'Filter current affairs',
                              onSubmit: e => { e.preventDefault(); set({ text: e.target.elements.text.value.trim() }); } },
    h('div', { class: 'field' }, h('label', { for: 'f-concept' }, 'Concept'),
      h('select', { id: 'f-concept', value: f.concept, 'data-testid': 'filter-concept', onChange: e => set({ concept: e.target.value }) },
        h('option', { value: '' }, 'All concepts'),
        s.concepts.map(c => owned('W3', 'option', { value: c.id }, c.name)))),
    h('div', { class: 'field' }, h('label', { for: 'f-provider' }, 'Provider'),
      h('select', { id: 'f-provider', value: f.provider, onChange: e => set({ provider: e.target.value }) },
        h('option', { value: '' }, 'All providers'),
        s.providers.map(p => owned('W4', 'option', { value: p }, p)))),
    h('div', { class: 'field', style: 'flex:1 1 220px' }, h('label', { for: 'f-catext' }, 'Words in the title or summary'),
      h('input', { id: 'f-catext', name: 'text', type: 'search', value: f.text })),
    h('button', { class: 'btn secondary', type: 'submit' }, 'Apply'),
    (f.concept || f.provider || f.text) ? h('a', { class: 'btn ghost', href: href('ca') }, 'Clear') : null);

  const list = view.rows.length ? h('ol', { class: 'list', 'data-testid': 'ca-list' }, view.rows.map(r => h('li', null,
    h('a', { class: 'list-row', href: href('ca', r.id), 'data-ca': r.id },
      h('div', { style: 'min-width:0' },
        owned('W4', 'div', { class: 'list-title' }, r.title),
        h('div', { class: 'list-meta' },
          conceptName(r.concept.id),
          ' · ', owned('W4', 'span', null, r.provider || 'Provider not recorded'),
          ' · ', owned('W4', 'span', null, r.source_kind),
          ' · reported ', owned('W4', 'span', null, r.reported))),
      h('div', { class: 'list-side' },
        stateGlyph(store.item(r.id)),
        tierBadge(r.tier),
        owned('W4', 'span', { class: ['badge', r.verification === 'Not verified' ? 'warn' : 'ok', 'dashed'],
                              'data-verification': r.verification }, r.verification),
        r.link ? owned('W4', 'span', { class: 'badge quiet dashed' }, r.link) : null)))))
    : h('div', { class: 'card-body' }, empty('No item matches', 'Change or clear the filters.'));

  const pageLink = (n, text) => h('a', {
    class: 'btn secondary small', href: href('ca', null, Object.assign({}, f, { page: n })),
    'aria-disabled': (n < 1 || n > view.pages) ? 'true' : null, tabindex: (n < 1 || n > view.pages) ? '-1' : null,
    onClick: (n < 1 || n > view.pages) ? (e => e.preventDefault()) : null,
  }, text);

  return {
    title: 'Current Affairs',
    crumbs: [['Current Affairs']],
    node: h('div', null,
      pageHead({ eyebrow: 'Material', title: 'Current affairs', lede: owned('W4', 'span', null, s.lede) }),
      h('div', { class: 'stack' },
        s.tier1_note ? notice('limit', 'Not reachable', owned('W4', 'span', null, s.tier1_note)) : null,
        s.draft_links ? notice('info', 'Draft links',
          `${s.draft_links} of ${s.items} concept links are drafts W4 derived from the source text. None has been reviewed by a person.`) : null,
        card({ flush: true, testid: 'ca-browser' }, filters, list,
          h('nav', { class: 'pager', 'aria-label': 'Item pages' },
            h('span', { class: 'small muted', 'data-testid': 'ca-range' }, view.total
              ? `${(view.page - 1) * view.per_page + 1}–${Math.min(view.page * view.per_page, view.total)} of ${view.total}`
              : 'No items'),
            h('span', { class: 'row' }, pageLink(view.page - 1, 'Previous'),
              h('span', { class: 'small muted' }, `Page ${view.page} of ${view.pages}`),
              pageLink(view.page + 1, 'Next')))))),
  };
}

/* ================================================================== #/ca/<item> */
async function detail({ route, store, refresh }) {
  const caIndex = await store.caIndex(W4);
  const it = W4.getCAItem(caIndex, route.param);
  const idx = store.item(route.param);          // the application's own index entry
  if (!it || !idx) return notFound(`current-affairs item ${route.param}`, ['All current affairs', href('ca')]);
  if (!route.visit) route.visit = Math.random().toString(36).slice(2);
  recordExposure(idx, route.visit);

  const record = stateOf(idx);
  const learner = W4.learnerView(record);
  const action = W4.revisionActionFor(idx, record, signalOf(idx));
  const ev = it.event;
  const src = it.source;
  const ver = it.verification;

  const why = card({ title: 'Why this item is here', testid: 'ca-why' },
    h('p', { style: 'margin:0 0 10px' }, 'W4 links this item to ',
      h('a', { href: href('concept', it.concept.id) }, conceptName(it.concept.id)), '.'),
    owned('W4', 'p', { class: 'small muted', style: 'margin:0' }, it.concept.link.description),
    it.concept.link.explanation
      ? h('details', null, h('summary', null, 'How W4 derived the link'),
          owned('W4', 'p', { class: 'small', style: 'margin:6px 0 0' }, it.concept.link.explanation))
      : null);

  const axis = (block, key) => h('div', { class: 'axis', 'data-axis': key },
    owned('W4', 'div', { class: 'label' }, block.label),
    owned('W4', 'div', null, block.display || 'Not stated'));
  const event = card({ title: ev.heading, testid: 'ca-event' },
    ev.summary ? owned('W4', 'p', { style: 'margin:0 0 10px' }, ev.summary)
               : empty('No summary', 'W4 publishes no summary for this item.'),
    ev.content_note ? owned('W4', 'p', { class: 'small muted' }, ev.content_note) : null,
    h('div', { class: 'axes' },
      axis(ev.reported, 'reported'),
      axis(ev.occurred, 'occurred'),
      axis(ev.stated_in_text, 'stated_in_text')),
    ev.occurred.basis ? owned('W4', 'p', { class: 'small muted', style: 'margin:8px 0 0' }, ev.occurred.basis) : null,
    ev.axes_note ? owned('W4', 'p', { class: 'small muted', style: 'margin:8px 0 0' }, ev.axes_note) : null);

  const claims = card({ title: `Claims (${it.claims.length})`, flush: true, testid: 'ca-claims',
                        hint: 'Each with W4’s banner, word for word' },
    it.claims.length ? h('ol', { class: 'list' }, it.claims.map(c => h('li', { class: 'claim' },
      owned('W4', 'p', { style: 'margin:0' }, c.statement),
      owned('W4', 'div', { class: 'banner', 'data-testid': 'ca-banner' }, c.banner),
      h('div', { class: 'row', style: 'margin-top:6px' },
        tierBadge(c.tier),
        owned('W4', 'span', { class: 'badge quiet solid' }, c.source_kind || ''),
        owned('W4', 'span', { class: 'badge quiet dotted' }, c.status || ''),
        c.usable_as_fact ? badge('Usable as fact', 'ok') : badge('Not usable as fact', 'warn', 'dashed')))))
      : h('div', { class: 'card-body' }, empty('No extracted claims',
          ev.content_state === 'NO_EXTRACTED_CLAIMS'
            ? 'W4 extracted no claim from this item. The summary above is the record.'
            : 'W4 publishes no claim for this item.')));

  const source = card({ title: src.heading, testid: 'ca-source', hint: 'Provenance only' },
    kv([
      ['Provider', owned('W4', 'span', null, src.provider || 'Not recorded')],
      ['Source kind', owned('W4', 'span', null, src.source_kind)],
      ['Tier', tierBadge(src.tier)],
      ['Document', owned('W4', 'span', null, src.document.display)],
      ['Pages', owned('W4', 'span', { 'data-testid': 'ca-pages' }, src.pages.display)],
    ]),
    src.document.title_basis ? owned('W4', 'p', { class: 'small muted', style: 'margin:8px 0 0' },
      `Document title: ${src.document.title_basis}.`) : null,
    owned('W4', 'p', { class: 'small muted', style: 'margin:8px 0 0' }, src.note));

  const verification = card({ title: ver.heading, testid: 'ca-verification', hint: 'Status only' },
    h('div', { class: 'row' },
      owned('W4', 'span', { class: ['badge', ver.usable_as_fact ? 'ok' : 'warn', 'solid'],
                            'data-testid': 'ca-verification-headline' }, ver.headline),
      ver.reviewed_by_person ? badge('Reviewed by a person', 'ok') : badge('Not reviewed by a person', 'quiet', 'dotted')),
    owned('W4', 'ul', { class: 'lines' }, ver.lines.map(x => h('li', null, x))),
    kv([
      ['Claim status', owned('W4', 'span', null, (ver.claim_statuses || []).join(', ') || 'Not recorded')],
      ['Corroboration', owned('W4', 'span', null, ver.corroboration || 'Not recorded')],
      ['Platform check', ver.platform_assessment],
    ]),
    owned('W4', 'p', { class: 'small muted', style: 'margin:8px 0 0' }, ver.note));

  let notesEl;
  const learnerCard = card({ title: learner.heading, hint: 'Kept on this device', testid: 'ca-learner' },
    kv([
      ['Opened', `${learner.opened.count} ${learner.opened.count === 1 ? 'time' : 'times'}`],
      ['First opened', fmtDate(learner.opened.first_seen)],
      ['Last opened', fmtDate(learner.opened.last_seen)],
    ], 'tight'),
    h('div', { class: 'field', style: 'margin-top:12px' },
      h('label', { for: 'ca-notes' }, 'Your notes'),
      notesEl = h('textarea', { id: 'ca-notes', value: learner.notes.text, 'data-focus-key': 'ca-notes' }),
      h('div', { class: 'row between' },
        h('span', { class: 'help' }, learner.notes.saved_at ? `Saved ${fmtDate(learner.notes.saved_at)}` : 'Not saved yet'),
        h('button', { class: 'btn secondary small', type: 'button', 'data-focus-key': 'ca-save',
                      onClick: () => { saveResponse(idx, notesEl.value); refresh(); } }, 'Save notes'))),
    owned('W4', 'p', { class: 'small muted', style: 'margin:10px 0 0' }, learner.note),
    notice('boundary', 'No recall step', 'A current-affairs item has no source passage to reveal, so there is nothing '
      + 'to recall against and no self-assessment is offered.'));

  /* Two statements from two owners, kept apart: what the revision engine does
     with this item, in W4's words with W3's state meaning under it; and the
     learner's own reminder. */
  const revisionCard = card({ title: 'Revision', testid: 'ca-revision' },
    h('div', { 'data-testid': 'ca-engine', 'data-engine-state': action.engine.state || '' },
      owned('W4', 'p', { class: 'small', style: 'margin:0', 'data-testid': 'ca-engine-label' }, action.engine.label),
      action.engine.meaning
        ? owned('W3', 'p', { class: 'small muted', style: 'margin:4px 0 0', 'data-testid': 'ca-engine-meaning' },
            action.engine.meaning)
        : null),
    h('div', { class: 'row', style: 'margin-top:10px' },
      owned('W4', 'span', { class: 'pill', 'data-testid': 'ca-current-mark' }, action.current_label)),
    h('div', { style: 'margin-top:10px' }, choice({
      name: 'ca-mark', legend: 'Your own reminder', values: action.marks.map(m => m.value),
      labels: Object.fromEntries(action.marks.map(m => [m.value, owned('W4', 'span', null, m.label)])),
      current: action.current === 'NOT_SET' ? null : action.current, testid: 'ca-mark',
      help: 'Recorded on this device. It changes nothing about the item or its source.',
      onPick: v => { setRevisionState(idx, v); refresh(); },
    })),
    owned('W4', 'p', { class: 'small muted', style: 'margin:10px 0 0', 'data-testid': 'ca-revision-note' }, action.note),
    action.set_at ? h('p', { class: 'small muted', style: 'margin:6px 0 0' }, `Set ${fmtDate(action.set_at)}`) : null);

  const concept = card({ title: it.concept.heading, testid: 'ca-concept' },
    h('a', { href: href('concept', it.concept.id), class: 'list-title' }, conceptName(it.concept.id)),
    h('div', { class: 'row', style: 'margin-top:8px' },
      owned('W4', 'span', { class: 'badge quiet dashed' }, it.concept.link.label),
      it.concept.link.reviewed_by_person ? badge('Reviewed by a person', 'ok') : badge('Not reviewed by a person', 'quiet', 'dotted')),
    it.concept.link.created_by_similarity === false
      ? h('p', { class: 'small muted', style: 'margin:8px 0 0' }, 'Not created by similarity or keyword overlap.') : null);

  return {
    title: it.title,
    nav: 'ca',
    crumbs: [['Current Affairs', href('ca')], [owned('W4', 'span', null, it.title)]],
    node: h('div', null,
      pageHead({
        eyebrow: 'Current affairs', title: it.title, titleOwner: 'W4',
        badges: [tierBadge(src.tier),
                 owned('W4', 'span', { class: 'badge quiet solid' }, src.source_kind),
                 owned('W4', 'span', { class: ['badge', ver.usable_as_fact ? 'ok' : 'warn', 'solid'] }, ver.headline),
                 owned('W4', 'span', { class: 'badge quiet dashed' }, it.concept.link.label)],
      }),
      h('div', { class: 'split' },
        h('div', { class: 'stack' }, why, event, claims),
        h('aside', { class: 'stack', 'aria-label': 'Source, verification, your record' },
          learnerCard, revisionCard, source, verification, concept))),
  };
}
