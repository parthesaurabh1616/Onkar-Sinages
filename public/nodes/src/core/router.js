/* =========================================================================
   router.js — hash routing.

   Hash routes keep the application servable by any static file server with no
   rewrite rules, and make every page a real, bookmarkable, reloadable URL:

     #/dashboard
     #/syllabus                    #/syllabus/SYL%3AP1.4
     #/concept/CON%3Afundamental-rights
     #/study/CON%3Afundamental-rights?item=PRACTICE%3Arecall%3A...
     #/pyq?year=2023&page=2         #/ca?concept=...
     #/revision   #/analytics   #/search?q=rights

   Identifiers contain ':' and are always percent-encoded in the path.
   ========================================================================= */

export function parse(hash) {
  const raw = String(hash || '').replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(p => {
    try { return decodeURIComponent(p); } catch (e) { return p; }
  });
  const query = {};
  for (const [k, v] of new URLSearchParams(qs || '')) query[k] = v;
  return { section: parts[0] || 'dashboard', param: parts[1] || null, query };
}

export function href(section, param, query) {
  let out = '#/' + section;
  if (param) out += '/' + encodeURIComponent(param);
  const q = query && Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '');
  if (q && q.length) out += '?' + new URLSearchParams(q).toString();
  return out;
}

export function go(section, param, query) {
  const next = href(section, param, query);
  if (location.hash === next) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = next;
}

export function start(onChange) {
  window.addEventListener('hashchange', () => onChange(parse(location.hash)));
  onChange(parse(location.hash));
}
