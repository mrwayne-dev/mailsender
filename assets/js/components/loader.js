/**
 * loader.js — loading-state helpers.
 */

/** HTML for a centered loading block (dark spinner for light backgrounds). */
export function loaderHTML(label = 'Loading…') {
  return `<div class="loader"><span class="spinner spinner--dark spinner--lg"></span><span>${label}</span></div>`;
}

/** Replace a node's contents with the loader. */
export function showLoader(node, label) {
  if (node) node.innerHTML = loaderHTML(label);
}
