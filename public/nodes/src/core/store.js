/* =========================================================================
   store.js — read-model access.

   Startup loads two small files: the application shell index and W3's
   revision spec. Everything heavier is fetched when a page needs it and then
   cached for the session. The corpus is never loaded to paint a page.
   Window adapters (W2 questions, W4 current affairs) are indexed once per
   shard and cached beside it.
   ========================================================================= */

const cache = new Map();

/* A shard's address resolves against the application's own directory - two
   levels above this module - not against the page address, so the application
   reads its read model wherever it is mounted: at / when served locally, and at
   /nodes/ inside the ONKAR SINAGES site, where the page itself is /nodes
   (M010.5). Outside a browser - the windows' node harnesses - the relative path
   is passed through unchanged. */
const APP_ROOT = typeof document === 'undefined' ? null : new URL('../../', import.meta.url);
const address = path => (APP_ROOT ? new URL(path, APP_ROOT).href : path);

function json(path) {
  if (!cache.has(path)) {
    cache.set(path, fetch(address(path), { cache: 'no-cache' }).then(r => {
      if (!r.ok) throw new Error(`${path} could not be read (HTTP ${r.status})`);
      return r.json();
    }).catch(e => { cache.delete(path); throw e; }));
  }
  return cache.get(path);
}

/* THE PUBLIC EDITION (M010.7). The site at /nodes serves W1's export: a
   projection of this workspace that reproduces no third-party source text and
   carries no current affairs. The export marks the entry page
   <html data-edition="public">; pages read this flag and say what is not
   reproduced where the text would have been. Served locally, the workspace is
   complete and the flag is false. */
export const PUBLIC = typeof document !== 'undefined' && document.documentElement.dataset.edition === 'public';

export const slug = cid => String(cid).replace(/:/g, '_');

/* every practice entry of every concept file read so far, with the concept that
   published it: the published source of a recall item's passage, which
   core/domain.js referentOf() reads (M010.6) */
const published = new Map();

const memo = new Map();
function once(key, make) {
  if (!memo.has(key)) memo.set(key, make().catch(e => { memo.delete(key); throw e; }));
  return memo.get(key);
}

export const store = {
  shell: null,
  spec: null,

  async boot() {
    const [shell, rev] = await Promise.all([
      json('read-model/app-shell.json'),
      json('read-model/revision.json'),
    ]);
    this.shell = shell;
    this.spec = rev.spec;
    // the app shards are a projection of a specific read-model build; if the
    // read model was rebuilt without them, say so rather than render stale data
    this.stale = !!(shell.built_from && rev.built_at
                    && shell.built_from.revision_built_at !== rev.built_at);
    return shell;
  },

  /* fails closed: only a concept the shell index publishes is fetched */
  concept(cid) {
    if (!this.conceptSummary(cid)) {
      return Promise.reject(new Error(`no concept ${cid} is published in this build`));
    }
    return json(`read-model/concepts/${slug(cid)}.json`).then(d => {
      for (const p of (d && d.practice) || []) published.set(p.id, { concept: cid, practice: p });
      return d;
    });
  },
  practiceEntry(id) { return published.get(id) || null; },
  pyq() { return json('read-model/app-pyq.json'); },
  ca() {
    if (PUBLIC) return Promise.reject(new Error('Current affairs are not part of the public version.'));
    return json('read-model/app-ca.json');
  },

  /* W2's question index and W4's current-affairs index, built once per shard */
  pyqIndex(adapter) { return once('pyq-index', async () => adapter.indexQuestions(await this.pyq())); },
  caIndex(adapter) { return once('ca-index', async () => adapter.indexCA(await this.ca())); },

  conceptSummary(cid) { return (this.shell && this.shell.concepts[cid]) || null; },
  item(id) {
    if (!this.shell) return null;
    return this.shell.items[id] || this.shell.ca_items[id] || null;
  },
  sectionOf(sylId) {
    for (const p of this.shell.syllabus.papers) {
      for (const s of p.sections) if (s.id === sylId) return { paper: p, section: s };
    }
    return null;
  },
};
