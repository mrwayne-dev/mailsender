/**
 * preview.js — sandboxed email preview with desktop/mobile width toggle.
 * The email HTML is rendered inside an <iframe srcdoc> so its styles never
 * leak into the app.
 *
 *   const p = createPreview();
 *   container.appendChild(p.el);
 *   p.setHtml('<html>…</html>');
 */
import { el } from '../utils/dom.js';

export function createPreview(title = 'Live preview') {
  const node = el(`
    <div class="preview">
      <div class="preview__bar">
        <span class="field__label">${title}</span>
        <div class="preview__modes">
          <button type="button" class="preview__mode is-active" data-mode="desktop">Desktop</button>
          <button type="button" class="preview__mode" data-mode="mobile">Mobile</button>
        </div>
      </div>
      <div class="preview__stage">
        <iframe class="preview__frame" title="${title}"></iframe>
      </div>
    </div>`);

  const frame = node.querySelector('.preview__frame');
  node.querySelectorAll('.preview__mode').forEach((btn) => {
    btn.addEventListener('click', () => {
      node.querySelectorAll('.preview__mode').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      frame.classList.toggle('is-mobile', btn.dataset.mode === 'mobile');
    });
  });

  return {
    el: node,
    setHtml(html) { frame.srcdoc = html || ''; },
  };
}
