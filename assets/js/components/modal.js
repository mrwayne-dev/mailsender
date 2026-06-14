/**
 * modal.js — overlay dialog. openModal returns a controller with .close().
 */
import { el } from '../utils/dom.js';

export function openModal({ title = '', body, footer, wide = false, onClose } = {}) {
  const root = document.getElementById('modal-root');
  const overlay = el(`
    <div class="modal-overlay">
      <div class="modal ${wide ? 'modal--wide' : ''}" role="dialog" aria-modal="true">
        <div class="modal__head">
          <h3 class="modal__title"></h3>
          <button class="modal__close" aria-label="Close">&times;</button>
        </div>
        <div class="modal__body"></div>
      </div>
    </div>`);

  overlay.querySelector('.modal__title').textContent = title;

  const bodyEl = overlay.querySelector('.modal__body');
  if (typeof body === 'string') bodyEl.innerHTML = body;
  else if (body instanceof Node) bodyEl.appendChild(body);

  const modal = overlay.querySelector('.modal');
  if (footer) {
    const foot = el('<div class="modal__foot"></div>');
    if (typeof footer === 'string') foot.innerHTML = footer;
    else if (footer instanceof Node) foot.appendChild(footer);
    modal.appendChild(foot);
  }

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    overlay.remove();
    document.removeEventListener('keydown', onKey);
    onClose?.();
  }
  function onKey(e) { if (e.key === 'Escape') close(); }

  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  overlay.querySelector('.modal__close').addEventListener('click', close);
  document.addEventListener('keydown', onKey);

  root.appendChild(overlay);
  return { close, overlay, bodyEl };
}

/**
 * confirmModal — a promise-based replacement for window.confirm().
 * Resolves true on confirm, false on cancel / dismiss.
 */
export function confirmModal({
  title = 'Are you sure?',
  message = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
} = {}) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => { if (!settled) { settled = true; resolve(val); } };

    const body = el('<p style="line-height:1.5;color:var(--color-ink-body)"></p>');
    body.textContent = message;

    const footer = el('<div class="row" style="gap:8px;justify-content:flex-end;width:100%"></div>');
    const cancel = el(`<button class="btn btn--ghost"></button>`);
    cancel.textContent = cancelLabel;
    const ok = el(`<button class="btn ${danger ? 'btn--danger' : 'btn--dark'}"></button>`);
    ok.textContent = confirmLabel;
    footer.append(cancel, ok);

    const modal = openModal({ title, body, footer, onClose: () => done(false) });
    cancel.addEventListener('click', () => { done(false); modal.close(); });
    ok.addEventListener('click', () => { done(true); modal.close(); });
    ok.focus();
  });
}
