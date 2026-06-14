/**
 * toast.js — transient notifications.
 */
import { el } from '../utils/dom.js';

const ICONS = { success: 'ph-check-circle', error: 'ph-warning-circle', info: 'ph-info' };

export function toast(message, type = 'info', timeout = 3500) {
  const host = document.getElementById('toast-host');
  if (!host) return;
  const node = el(`
    <div class="toast toast--${type}">
      <i class="ph ${ICONS[type] || ICONS.info}"></i>
      <span></span>
    </div>`);
  node.querySelector('span').textContent = message;
  host.appendChild(node);
  setTimeout(() => {
    node.style.opacity = '0';
    node.style.transition = 'opacity 0.2s ease';
    setTimeout(() => node.remove(), 200);
  }, timeout);
}
