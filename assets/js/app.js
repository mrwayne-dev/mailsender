/**
 * app.js — SPA entry point.
 *   1. Resolve the current session
 *   2. Register routes + start the router
 *   3. Wire global auth-expiry handling
 */
import { api } from './utils/api.js';
import { initRouter, setAuth, navigate } from './router.js';

const routes = [
  { path: '/login',     view: () => import('./pages/public/login.js'),    auth: false },
  { path: '/register',  view: () => import('./pages/public/register.js'), auth: false },
  { path: '/dashboard', view: () => import('./pages/user/dashboard.js'), auth: true },
  { path: '/compose',   view: () => import('./pages/user/compose.js'),   auth: true },
  { path: '/templates', view: () => import('./pages/user/templates.js'), auth: true },
  { path: '/records',   view: () => import('./pages/user/records.js'),   auth: true },
  { path: '/settings',  view: () => import('./pages/user/settings.js'),  auth: true },
];

async function boot() {
  try {
    const session = await api.get('/auth/session');
    setAuth({ authenticated: !!session.authenticated, email: session.email });
  } catch {
    setAuth({ authenticated: false, email: null });
  }

  window.addEventListener('auth:expired', () => {
    setAuth({ authenticated: false, email: null });
    navigate('/login', true);
  });

  await initRouter(routes);
}

document.addEventListener('DOMContentLoaded', boot);
