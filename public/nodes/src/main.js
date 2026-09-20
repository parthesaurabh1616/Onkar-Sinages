/* =========================================================================
   main.js — boot, routing, shell chrome.
   ========================================================================= */
import { start, go, href } from './core/router.js';
import { h, mount, focusHeading } from './core/dom.js';
import { store } from './core/store.js';
import { overview } from './core/domain.js';
import * as dashboard from './pages/dashboard.js';
import * as study from './pages/study.js';
import * as syllabus from './pages/syllabus.js';
import * as concept from './pages/concept.js';
import * as pyq from './pages/pyq.js';
import * as ca from './pages/ca.js';
import * as revision from './pages/revision.js';
import * as analytics from './pages/analytics.js';
import * as search from './pages/search.js';
import * as method from './pages/method.js';

const ROUTES = { dashboard, study, syllabus, concept, pyq, ca, revision, analytics, search, method };
const TITLES = {
  dashboard: 'Dashboard', study: 'Study', syllabus: 'Syllabus', concept: 'Concept', pyq: 'PYQs',
  ca: 'Current Affairs', revision: 'Revision', analytics: 'Analytics', search: 'Search', method: 'Method',
};

const pageEl = document.getElementById('page');
const crumbsEl = document.getElementById('crumbs');
let lastHash = null;
let current = null;

window.__APP = { ready: false, route: null, renders: 0, errors: [] };

function setNav(key) {
  for (const a of document.querySelectorAll('#nav a[data-nav]')) {
    if (a.dataset.nav === key) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

function setCrumbs(parts) {
  const items = [['Workspace', href('dashboard')], ...parts];
  const nodes = [];
  items.forEach(([text, link], i) => {
    const last = i === items.length - 1;
    if (i) nodes.push(h('span', { class: 'sep', 'aria-hidden': 'true' }, '/'));
    nodes.push(last ? h('span', { class: 'here', 'aria-current': 'page' }, text)
                    : h('a', { href: link }, text));
  });
  mount(crumbsEl, ...nodes);
}

function updateChrome() {
  const o = overview();
  const learner = document.querySelector('#learner .learner-text');
  if (learner) {
    mount(learner, h('b', null, 'Local learner'), ` · ${o.exposed} of ${o.tracked} items opened`);
  }
  const rc = document.getElementById('nav-revision-count');
  if (rc) rc.textContent = o.due_or_uncertain ? String(o.due_or_uncertain) : '';
}

function errorView(e) {
  return h('div', { class: 'page-head' }, h('div', null,
    h('p', { class: 'eyebrow' }, 'Page unavailable'),
    h('h1', null, 'This page could not be built'),
    h('p', { class: 'lede' }, 'The workspace read the published data but could not assemble this page. '
      + 'Nothing was changed. The detail below is for reporting.'),
    h('pre', { class: 'mono small', style: 'white-space:pre-wrap' }, String(e && e.message || e))));
}

/* a page that waits on a shard says so, rather than leaving the old page in
   place with nothing happening. Nothing is shown for a render that is quick. */
function showLoading() {
  const el = document.getElementById('loading');
  const t = setTimeout(() => { if (el) el.hidden = false; }, 150);
  return () => { clearTimeout(t); if (el) el.hidden = true; };
}

async function render(route, { keepFocus = false } = {}) {
  current = route;
  const mod = ROUTES[route.section];
  const focusKey = keepFocus && document.activeElement && document.activeElement.dataset
    ? document.activeElement.dataset.focusKey : null;
  const doneLoading = showLoading();
  let out;
  try {
    if (!mod) throw new Error(`There is no page called “${route.section}”.`);
    out = await mod.render({ route, store, refresh: () => render(route, { keepFocus: true }) });
  } catch (e) {
    console.error(e);
    window.__APP.errors.push(String(e && e.message || e));
    out = { nav: route.section, crumbs: [['Error']], node: errorView(e) };
  } finally {
    doneLoading();
  }
  if (current !== route) return;          // a newer navigation superseded this render
  mount(pageEl, out.node);
  setNav(out.nav || route.section);
  setCrumbs(out.crumbs || [[TITLES[route.section] || route.section]]);
  document.title = `${out.title || TITLES[route.section] || 'Workspace'} · Nodes`;
  updateChrome();
  const qInput = document.getElementById('q');
  if (route.section !== 'search' && qInput && document.activeElement !== qInput) qInput.value = '';

  if (focusKey) {
    const el = pageEl.querySelector(`[data-focus-key="${CSS.escape(focusKey)}"]`);
    if (el) el.focus();
  } else if (!keepFocus && location.hash !== lastHash) {
    if (lastHash !== null) focusHeading(pageEl);
    window.scrollTo(0, 0);
  }
  lastHash = location.hash;
  document.body.dataset.route = route.section;
  window.__APP.route = route.section;
  window.__APP.renders += 1;
  window.__APP.ready = true;
}

function wireSearch() {
  const form = document.getElementById('search-form');
  const input = document.getElementById('q');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const q = input.value.trim();
    go('search', null, q ? { q } : undefined);
  });
  input.addEventListener('keydown', e => { if (e.key === 'Escape') { input.value = ''; input.blur(); } });
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
}

/* A section address under the application's own directory - /nodes/pyq/<id> on
   the ONKAR SINAGES site - names the same view as its hash address,
   /nodes#/pyq/<id>. It is rewritten to that form before anything routes, so
   every link, refresh and history entry after it uses one form (M010.6). */
const APP_DIR = new URL('../', import.meta.url).pathname;
function normaliseAddress() {
  if (!location.pathname.startsWith(APP_DIR)) return;
  const rest = location.pathname.slice(APP_DIR.length);
  let section = rest.split('/')[0];
  try { section = decodeURIComponent(section); } catch (e) { return; }
  if (!Object.prototype.hasOwnProperty.call(ROUTES, section)) return;
  const home = APP_DIR === '/' ? '/' : APP_DIR.slice(0, -1);
  history.replaceState(null, '', home + (location.hash || '#/' + rest + location.search));
}

async function boot() {
  normaliseAddress();
  try {
    await store.boot();
  } catch (e) {
    console.error(e);
    window.__APP.errors.push(String(e && e.message || e));
    mount(pageEl, h('div', { class: 'empty' }, h('b', null, 'The workspace data could not be loaded'),
      'Nothing was changed. The detail below is for reporting. ', h('span', { class: 'mono' }, String(e.message || e))));
    window.__APP.ready = true;
    return;
  }
  const foot = document.getElementById('nav-foot');
  if (foot) {
    foot.append(h('div', { style: 'margin-top:6px' },
      'Read model ', h('span', { class: 'mono' }, String(store.shell.built_from.core_built_at || '').slice(0, 10)),
      store.stale ? h('div', { class: 'badge warn solid', style: 'margin-top:6px' }, 'App shards are stale') : null));
  }
  wireSearch();
  // the skip link must not become a route: move focus, leave the hash alone
  const skip = document.querySelector('.skip');
  if (skip) skip.addEventListener('click', e => { e.preventDefault(); document.getElementById('main').focus(); });
  start(route => render(route));
}

boot();
