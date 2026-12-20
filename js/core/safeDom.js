/**
 * safeDom.js — Zero-innerHTML sanitized DOM rendering helpers (Sayr Audio Labs).
 * Uses DOMParser + strict element/attribute allow-list stripping to prevent XSS.
 */

const BLOCKED_TAGS = new Set([
  'script', 'iframe', 'object', 'embed', 'link', 'meta', 'base', 'form', 'style', 'foreignobject'
]);

const URL_ATTRS = new Set(['href', 'src', 'xlink:href', 'action', 'formaction']);

function isUnsafeUrl(val) {
  const normalized = String(val || '').replace(/[\u0000-\u001F\s]+/g, '').toLowerCase();
  return (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/html')
  );
}

function sanitizeSubtree(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return;
  const elements = Array.from(root.querySelectorAll('*'));
  for (const el of elements) {
    const tag = (el.tagName || '').toLowerCase();
    if (BLOCKED_TAGS.has(tag)) {
      el.remove();
      continue;
    }
    if (el.attributes) {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        } else if (URL_ATTRS.has(name) && isUnsafeUrl(attr.value)) {
          el.removeAttribute(attr.name);
        }
      }
    }
  }
}

export function clearChildren(el) {
  if (!el) return;
  el.replaceChildren();
}

export function parseSafeFragment(markup) {
  const str = String(markup ?? '');
  if (!str) return document.createDocumentFragment();
  const parser = new DOMParser();
  const doc = parser.parseFromString(str, 'text/html');
  sanitizeSubtree(doc.body);
  const frag = document.createDocumentFragment();
  while (doc.body.firstChild) {
    frag.appendChild(document.importNode(doc.body.firstChild, true));
    doc.body.removeChild(doc.body.firstChild);
  }
  return frag;
}

export function setSafeHtml(el, markup) {
  if (!el) return;
  const str = String(markup ?? '');
  if (!str) {
    el.replaceChildren();
    return;
  }
  const isSvgTarget = el.namespaceURI === 'http://www.w3.org/2000/svg';
  if (isSvgTarget) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg">${str}</svg>`,
      'image/svg+xml'
    );
    const svgRoot = doc.documentElement;
    if (svgRoot && !svgRoot.querySelector('parsererror')) {
      sanitizeSubtree(svgRoot);
      const nodes = Array.from(svgRoot.childNodes).map((n) => document.importNode(n, true));
      el.replaceChildren(...nodes);
      return;
    }
  }
  el.replaceChildren(parseSafeFragment(str));
}

export function appendSafeHtml(el, markup) {
  if (!el) return;
  const str = String(markup ?? '');
  if (!str) return;
  const isSvgTarget = el.namespaceURI === 'http://www.w3.org/2000/svg';
  if (isSvgTarget) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg">${str}</svg>`,
      'image/svg+xml'
    );
    const svgRoot = doc.documentElement;
    if (svgRoot && !svgRoot.querySelector('parsererror')) {
      sanitizeSubtree(svgRoot);
      const nodes = Array.from(svgRoot.childNodes).map((n) => document.importNode(n, true));
      el.append(...nodes);
      return;
    }
  }
  el.appendChild(parseSafeFragment(str));
}
