/**
 * router.js — history-API client router with an auth guard.
 *
 * Route shape: { path, view: () => import(...), auth: true|false }
 * The page module's default export is `render(targetNode)`.
 */
import { renderShell } from './components/shell.js';
import { showLoader } from './components/loader.js';

let routes = [];
let authState = { authenticated: false, email: null };

export function setAuth(state) { authState = { ...authState, ...state }; }
export function getAuth() { return authState; }

function matchRoute(path) {
  return routes.find((r) => r.path === path) || null;
}

export function navigate(path, replace = false) {
  if (path === location.pathname + location.search) { return resolve(); }
  if (replace) history.replaceState({}, '', path);
  else history.pushState({}, '', path);
  return resolve();
}

async function resolve() {
  const path = location.pathname;
  let route = matchRoute(path);

  // Unknown path → send somewhere sensible.
  if (!route) {
    return navigate(authState.authenticated ? '/dashboard' : '/login', true);
  }
  // Guard protected routes.
  if (route.auth && !authState.authenticated) {
    return navigate('/login', true);
  }
  // Already-authed users skip the public auth pages.
  if (!route.auth && authState.authenticated && (path === '/login' || path === '/register')) {
    return navigate('/dashboard', true);
  }

  const app = document.getElementById('app');
  let target;
  if (route.auth) {
    target = renderShell(path, authState);
  } else {
    app.innerHTML = '';
    target = app;
  }

  // Show a loader immediately while the page module loads/renders (authed
  // routes only — public auth pages render their own full-screen hero).
  if (route.auth) showLoader(target);

  try {
    const mod = await route.view();
    await mod.default(target);
  } catch (err) {
    console.error('Route render failed:', err);
    target.innerHTML = '<div class="content__inner"><p class="muted">Something went wrong loading this page.</p></div>';
  }
}

function interceptLinks(e) {
  const a = e.target.closest('a[data-link]');
  if (!a) return;
  e.preventDefault();
  navigate(a.getAttribute('href'));
}

export function initRouter(routeTable) {
  routes = routeTable;
  document.addEventListener('click', interceptLinks);
  window.addEventListener('popstate', resolve);
  return resolve();
}
