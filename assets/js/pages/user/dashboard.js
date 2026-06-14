/**
 * dashboard.js — send counts, quota remaining, and 5 most recent sends.
 */
import { api } from '../../utils/api.js';
import { escapeHtml } from '../../utils/dom.js';
import { formatDateTime, countUp } from '../../utils/format.js';
import { navigate } from '../../router.js';
import { loaderHTML } from '../../components/loader.js';

export default async function render(target) {
  target.innerHTML = `
    <div class="page-head">
      <div class="page-head__title"><h2>Dashboard</h2><p>Your sending at a glance.</p></div>
      <a href="/compose" data-link class="btn btn--dark"><i class="ph ph-paper-plane-tilt"></i> Compose</a>
    </div>
    <div id="dash" class="stack" style="gap:24px">${loaderHTML()}</div>`;

  let d;
  try { d = await api.get('/dashboard'); }
  catch (e) { target.querySelector('#dash').innerHTML = `<p class="muted">${escapeHtml(e.message)}</p>`; return; }

  const stat = (label, value, icon, suffix = '') => `
    <div class="stat reveal">
      <div class="stat__head"><span class="stat__label">${label}</span><i class="stat__icon ph ${icon}"></i></div>
      <div class="stat__value" data-count="${value}" data-suffix="${suffix}">0${suffix}</div>
    </div>`;

  const dash = target.querySelector('#dash');
  dash.innerHTML = `
    <div class="grid grid--4">
      ${stat('Sent today', d.today, 'ph-paper-plane-tilt')}
      ${stat('This week', d.week, 'ph-calendar-dots')}
      ${stat('This month', d.month, 'ph-calendar-check')}
      ${stat('Quota remaining', d.quotaRemaining, 'ph-gauge')}
    </div>
    <div class="card card--pad-lg">
      <div class="row row--between" style="margin-bottom:8px">
        <div class="card__title" style="margin:0">Recent sends</div>
        <a href="/records" data-link class="muted" style="font-size:14px">View all →</a>
      </div>
      <div id="recent"></div>
    </div>`;

  // Count-up animation
  dash.querySelectorAll('[data-count]').forEach((node) => {
    countUp(node, Number(node.dataset.count), node.dataset.suffix);
  });
  requestAnimationFrame(() => dash.querySelectorAll('.reveal').forEach((n) => n.classList.add('is-visible')));

  const recent = dash.querySelector('#recent');
  if (!d.recent.length) {
    recent.innerHTML = '<p class="muted" style="padding:8px 0">No emails sent yet.</p>';
  } else {
    recent.innerHTML = `<div class="recent-list">${d.recent.map((r) => `
      <div class="recent-item" data-id="${r.id}" style="cursor:pointer">
        <div>
          <div>${escapeHtml(r.recipient)}</div>
          <div class="muted" style="font-size:13px">${escapeHtml(r.template_name || '—')} · ${formatDateTime(r.sent_at)}</div>
        </div>
        <span class="badge badge--${r.status}">${r.status}</span>
      </div>`).join('')}</div>`;
    recent.querySelectorAll('[data-id]').forEach((row) => {
      row.addEventListener('click', () => navigate('/records'));
    });
  }
}
