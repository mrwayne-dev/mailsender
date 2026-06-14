/**
 * dom.js — tiny DOM helpers.
 */

/** Create an element from an HTML string (returns the first element). */
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** querySelector shorthand scoped to root (default: document). */
export const $  = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/** Escape a string for safe insertion as HTML text. */
export function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

/** Replace the contents of a node with a node or HTML string. */
export function mount(root, content) {
  root.innerHTML = '';
  if (typeof content === 'string') root.innerHTML = content;
  else if (content instanceof Node) root.appendChild(content);
  return root;
}

/** Debounce a function by `wait` ms. */
export function debounce(fn, wait = 250) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}
