/**
 * compose.js — pick a template, fill personalization fields, live preview, send.
 */
import { api } from '../../utils/api.js';
import { toast } from '../../components/toast.js';
import { createPreview } from '../../components/preview.js';
import { debounce, escapeHtml } from '../../utils/dom.js';

export default async function render(target) {
  let templates = [];
  try { templates = await api.get('/templates/list'); }
  catch (e) { target.innerHTML = `<p class="muted">${escapeHtml(e.message)}</p>`; return; }

  target.innerHTML = `
    <div class="page-head">
      <div class="page-head__title"><h2>Compose</h2><p>Send a personalized email.</p></div>
    </div>
    <div class="split">
      <div class="stack" style="gap:20px">
        <div class="card card--pad-lg stack" style="gap:20px">
          <label class="field"><span class="field__label">Template</span>
            <select class="select" id="tpl-select">
              <option value="">Select a template…</option>
              ${templates.map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`).join('')}
            </select>
          </label>
          <label class="field"><span class="field__label">Recipient email</span>
            <input class="input" id="recipient" type="email" placeholder="name@company.com"></label>
          <div id="vars-host" class="stack" style="gap:16px"></div>
          <button class="btn btn--dark btn--block" id="send-btn" disabled><i class="ph ph-paper-plane-tilt"></i> Send email</button>
        </div>
        ${templates.length ? '' : '<p class="muted">No templates yet — create one first.</p>'}
      </div>
      <div id="preview-host"></div>
    </div>`;

  const preview = createPreview('Live preview');
  target.querySelector('#preview-host').appendChild(preview.el);

  const select = target.querySelector('#tpl-select');
  const recipient = target.querySelector('#recipient');
  const varsHost = target.querySelector('#vars-host');
  const sendBtn = target.querySelector('#send-btn');

  let current = null; // { id, blocks, variables, subject }

  const refresh = debounce(async () => {
    if (!current) { preview.setHtml(''); return; }
    const vars = collectVars();
    try {
      const res = await api.post('/compose/preview', { blocks: current.blocks, vars });
      preview.setHtml(res.html);
    } catch { /* ignore */ }
  }, 250);

  function collectVars() {
    const vars = {};
    varsHost.querySelectorAll('[data-var]').forEach((i) => { vars[i.dataset.var] = i.value; });
    return vars;
  }

  function updateSendState() {
    sendBtn.disabled = !(current && recipient.value.trim());
  }

  function renderVarFields() {
    const vars = current?.variables || [];
    if (!vars.length) { varsHost.innerHTML = '<p class="field__hint">This template has no personalization fields.</p>'; return; }
    varsHost.innerHTML = vars.map((v) => `
      <label class="field"><span class="field__label">${escapeHtml(v)}</span>
        <input class="input" data-var="${escapeHtml(v)}" placeholder="${escapeHtml(v)}"></label>`).join('');
    varsHost.querySelectorAll('[data-var]').forEach((i) => i.addEventListener('input', refresh));
  }

  select.addEventListener('change', async () => {
    const id = Number(select.value);
    if (!id) { current = null; varsHost.innerHTML = ''; preview.setHtml(''); updateSendState(); return; }
    try {
      const tpl = await api.get(`/templates/get?id=${id}`);
      current = { id, blocks: tpl.blocks, variables: tpl.variables, subject: tpl.subject };
      renderVarFields();
      refresh();
      updateSendState();
    } catch (e) { toast(e.message, 'error'); }
  });

  recipient.addEventListener('input', updateSendState);

  sendBtn.addEventListener('click', async () => {
    if (!current) return;
    const to = recipient.value.trim();
    sendBtn.disabled = true;
    const old = sendBtn.innerHTML;
    sendBtn.innerHTML = '<span class="spinner"></span> Sending…';
    try {
      const res = await api.post('/compose/send', {
        template_id: current.id, recipient: to, vars: collectVars(),
      });
      toast(`Sent to ${to}${res.savedToSent ? ' (copied to Sent)' : ''}.`, 'success');
      recipient.value = '';
      varsHost.querySelectorAll('[data-var]').forEach((i) => { i.value = ''; });
      refresh();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      sendBtn.innerHTML = old;
      updateSendState();
    }
  });
}
