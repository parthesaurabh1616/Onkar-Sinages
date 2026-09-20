/* =========================================================================
   dom.js — build DOM nodes directly.

   Nothing in the application parses data as HTML. Every string from the read
   model enters the page as a text node, so a stem, a claim or a pedagogy
   method cannot inject markup no matter what it contains. The alpha built
   pages by concatenating template strings into innerHTML; this replaces that
   with construction, which makes escaping structural rather than remembered.

   Content ownership is marked on the element. Verbatim material quoted from a
   window's published record carries data-content-owner="W2|W3|W4|W5". The
   platform is accountable for every text node that is NOT inside such an
   element, and the application suite's language guard scans exactly that set.
   ========================================================================= */

const BOOLEAN_PROPS = new Set(['checked', 'disabled', 'hidden', 'selected', 'readonly']);

export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  let value;
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'class') {
        el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
      } else if (k === 'dataset') {
        for (const [dk, dv] of Object.entries(v)) if (dv != null) el.dataset[dk] = String(dv);
      } else if (k.startsWith('on') && typeof v === 'function') {
        el.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (k === 'value') {
        value = v;
      } else if (BOOLEAN_PROPS.has(k)) {
        el[k] = true;
        el.setAttribute(k, '');
      } else if (v === true) {
        el.setAttribute(k, '');
      } else {
        el.setAttribute(k, String(v));
      }
    }
  }
  append(el, kids);
  if (value !== undefined) el.value = value;
  return el;
}

function append(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k == null || k === false || k === true) continue;
    el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

/* replace a container's children */
export function mount(target, ...kids) {
  target.replaceChildren();
  append(target, kids);
  return target;
}

/* verbatim content owned by another window. The owner is recorded on the node
   so the guard can tell the platform's own words from the source's words. */
export function owned(owner, tag, props, ...kids) {
  return h(tag, Object.assign({}, props, { 'data-content-owner': owner }), ...kids);
}

export const frag = (...kids) => {
  const f = document.createDocumentFragment();
  append(f, kids);
  return f;
};

/* move keyboard focus to a page's main heading after navigation, so a screen
   reader or keyboard user lands on the new content rather than the old link */
export function focusHeading(root) {
  const hd = root.querySelector('h1');
  if (hd) {
    hd.setAttribute('tabindex', '-1');
    hd.focus({ preventScroll: true });
  }
}
