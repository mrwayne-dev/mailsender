/**
 * records.js — searchable table of sent emails; row opens the exact delivered
 * email, with a one-click resend.
 */
import { api } from '../../utils/api.js';
import { toast } from '../../components/toast.js';
import { openModal } from '../../components/modal.js';
import { createPreview } from '../../components/preview.js';
import { debounce, escapeHtml, el } from '../../utils/dom.js';
import { formatDateTime } from '../../utils/format.js';
import { loaderHTML } from '../../components/loader.js';

export default async function render(target) {
  target.innerHTML = `
    <div class="page-head">
      <div class="page-head__title"><h2>Records</h2><p>Every email you've sent.</p></div>
      <div class="search">
        <i class="ph ph-magnifying-glass"></i>
        <input id="rec-search" type="search" placeholder="Search by recipient…">
      </div>
    </div>
    <div id="rec-table"></div>`;

  const host = target.querySelector('#rec-table');

  async function load(q = '') {
    host.innerHTML = loaderHTML();
    let rows;
    try { rows = await api.get(`/records/list${q ? `?q=${encodeURIComponent(q)}` : ''}`); }
    catch (e) { host.innerHTML = `<p class="muted">${escapeHtml(e.message)}</p>`; return; }

    if (!rows.length) {
      host.innerHTML = `<div class="table-wrap"><div class="table__empty">${q ? 'No matches.' : 'No emails sent yet.'}</div></div>`;
      return;
    }

    host.innerHTML = `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Date</th><th>Recipient</th><th>Template</th><th>Subject</th><th>Status</th></tr></thead>
        <tbody>
          ${rows.map((r) => `
            <tr data-id="${r.id}">
              <td>${formatDateTime(r.sent_at)}</td>
              <td>${escapeHtml(r.recipient)}</td>
              <td>${escapeHtml(r.template_name || '—')}</td>
              <td>${escapeHtml(r.subject || '—')}</td>
              <td><span class="badge badge--${r.status}">${r.status}</span></td>
            </tr>`).join('')}
        </tbody>
      </table></div>`;

    host.querySelectorAll('tr[data-id]').forEach((tr) => {
      tr.addEventListener('click', () => openRecord(Number(tr.dataset.id), () => load(searchInput.value.trim())));
    });
  }

  const searchInput = target.querySelector('#rec-search');
  searchInput.addEventListener('input', debounce(() => load(searchInput.value.trim()), 300));
  load();
}

async function openRecord(id, onResent) {
  let rec;
  try { rec = await api.get(`/records/get?id=${id}`); }
  catch (e) { toast(e.message, 'error'); return; }

  const body = el('<div class="stack" style="gap:16px"></div>');
  body.appendChild(el(`
    <div class="grid grid--2">
      <div><div class="field__hint">Recipient</div><div>${escapeHtml(rec.recipient)}</div></div>
      <div><div class="field__hint">Sent</div><div>${formatDateTime(rec.sent_at)}</div></div>
      <div><div class="field__hint">Template</div><div>${escapeHtml(rec.template_name || '—')}</div></div>
      <div><div class="field__hint">Status</div><div><span class="badge badge--${rec.status}">${rec.status}</span></div></div>
    </div>`));
  if (rec.subject) body.appendChild(el(`<div><div class="field__hint">Subject</div><div>${escapeHtml(rec.subject)}</div></div>`));
  if (rec.error_message) body.appendChild(el(`<div class="badge badge--failed" style="white-space:normal">${escapeHtml(rec.error_message)}</div>`));

  const preview = createPreview('Delivered email');
  body.appendChild(preview.el);

  const resendBtn = el(`<button class="btn btn--dark"><i class="ph ph-arrow-counter-clockwise"></i> Resend</button>`);
  const footer = el('<div class="row"></div>');
  footer.appendChild(resendBtn);

  const modal = openModal({ title: `Email #${rec.id}`, body, footer, wide: true });
  preview.setHtml(rec.rendered_html);

  resendBtn.addEventListener('click', async () => {
    resendBtn.disabled = true;
    const old = resendBtn.innerHTML;
    resendBtn.innerHTML = '<span class="spinner"></span> Resending…';
    try {
      const res = await api.post('/records/resend', { id: rec.id });
      toast(`Resent to ${rec.recipient}${res.savedToSent ? ' (copied to Sent)' : ''}.`, 'success');
      modal.close();
      onResent?.();
    } catch (e) {
      toast(e.message, 'error');
      resendBtn.disabled = false;
      resendBtn.innerHTML = old;
    }
  });
}
