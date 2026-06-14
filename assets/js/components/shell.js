/**
 * shell.js — authenticated app layout.
 * Desktop: dark sidebar + content. Mobile: a slim top bar (brand + logout)
 * plus a floating bottom navigation dock.
 * renderShell mounts the shell into #app and returns the node where the
 * current page should render.
 */
import { api } from '../utils/api.js';
import { navigate } from '../router.js';

const NAV = [
  { path: '/dashboard', label: 'Dashboard', icon: 'ph-gauge' },
  { path: '/compose',   label: 'Compose',   icon: 'ph-paper-plane-tilt' },
  { path: '/templates', label: 'Templates', icon: 'ph-squares-four' },
  { path: '/records',   label: 'Records',   icon: 'ph-table' },
  { path: '/settings',  label: 'Settings',  icon: 'ph-gear' },
];

export function renderShell(activePath, auth) {
  const app = document.getElementById('app');

  const sideLinks = NAV.map((item) => `
    <a href="${item.path}" data-link
       class="sidebar__link ${activePath === item.path ? 'is-active' : ''}">
      <i class="ph ${item.icon}"></i><span>${item.label}</span>
    </a>`).join('');

  const dockLinks = NAV.map((item) => `
    <a href="${item.path}" data-link
       class="dock__link ${activePath === item.path ? 'is-active' : ''}"
       aria-label="${item.label}">
      <i class="ph ${item.icon}"></i>
    </a>`).join('');

  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="sidebar__brand">
          <i class="ph-fill ph-paper-plane-tilt"></i><span>Mailsender</span>
        </div>
        <nav class="sidebar__nav">${sideLinks}</nav>
        <div class="sidebar__footer">
          <div class="sidebar__user">${auth?.email || ''}</div>
          <button id="logout-btn" class="btn btn--sm btn--block sidebar__logout">
            <i class="ph ph-sign-out"></i> Log out
          </button>
        </div>
      </aside>

      <header class="mobile-bar">
        <div class="sidebar__brand" style="margin:0;color:var(--color-ink-primary)">
          <i class="ph-fill ph-paper-plane-tilt"></i><span>Mailsender</span>
        </div>
        <button id="logout-btn-m" class="btn btn--ghost btn--icon btn--sm" aria-label="Log out">
          <i class="ph ph-sign-out"></i>
        </button>
      </header>

      <div class="content"><div id="view" class="content__inner"></div></div>

      <nav class="mobile-dock" aria-label="Primary">${dockLinks}</nav>
    </div>`;

  async function logout() {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    const { setAuth } = await import('../router.js');
    setAuth({ authenticated: false, email: null });
    navigate('/login', true);
  }
  app.querySelector('#logout-btn').addEventListener('click', logout);
  app.querySelector('#logout-btn-m').addEventListener('click', logout);

  return app.querySelector('#view');
}
