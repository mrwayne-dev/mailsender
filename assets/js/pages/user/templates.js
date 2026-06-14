/**
 * templates.js — list templates, and a block editor with live dual preview.
 */
import { api } from '../../utils/api.js';
import { toast } from '../../components/toast.js';
import { createPreview } from '../../components/preview.js';
import { createBlockEditor } from '../../components/block-editor.js';
import { confirmModal } from '../../components/modal.js';
import { debounce, escapeHtml } from '../../utils/dom.js';
import { formatDate } from '../../utils/format.js';
import { loaderHTML } from '../../components/loader.js';

export default async function render(target) {
  // Brand defaults seed new templates.
  let settings = {};
  try { settings = await api.get('/settings/get'); } catch { /* ignore */ }

  await renderList(target, settings);
}

async function renderList(target, settings) {
  target.innerHTML = `
    <div class="page-head">
      <div class="page-head__title"><h2>Templates</h2><p>Reusable, branded email layouts.</p></div>
      <button class="btn btn--dark" id="new-tpl"><i class="ph ph-plus"></i> New template</button>
    </div>
    <div id="tpl-list" class="grid grid--3"></div>`;

  target.querySelector('#new-tpl').addEventListener('click', () => openEditor(target, settings, null));

  const host = target.querySelector('#tpl-list');
  host.innerHTML = loaderHTML();
  let items = [];
  try { items = await api.get('/templates/list'); }
  catch (e) { host.innerHTML = `<p class="muted">${escapeHtml(e.message)}</p>`; return; }

  if (!items.length) {
    host.innerHTML = `<div class="card card--warm" style="grid-column:1/-1;text-align:center;padding:48px">
      <p class="muted">No templates yet. Create your first one.</p></div>`;
    return;
  }

  host.innerHTML = items.map((t) => `
    <div class="card" data-id="${t.id}">
      <div class="card__title">${escapeHtml(t.name)}</div>
      <p class="muted" style="font-size:14px">${escapeHtml(t.subject || 'No subject')}</p>
      <p class="muted" style="font-size:13px;margin-top:8px">Updated ${formatDate(t.updated_at)}</p>
      <div class="row" style="margin-top:16px;gap:8px">
        <button class="btn btn--ghost btn--sm" data-edit><i class="ph ph-pencil-simple"></i> Edit</button>
        <button class="btn btn--ghost btn--sm" data-dup><i class="ph ph-copy"></i> Duplicate</button>
        <button class="btn btn--ghost btn--sm" data-del title="Delete"><i class="ph ph-trash"></i></button>
      </div>
    </div>`).join('');

  host.querySelectorAll('[data-id]').forEach((card) => {
    const id = Number(card.dataset.id);
    const name = card.querySelector('.card__title')?.textContent || 'This template';
    card.querySelector('[data-edit]').addEventListener('click', () => openEditor(target, settings, id));
    card.querySelector('[data-dup]').addEventListener('click', async () => {
      try { await api.post('/templates/duplicate', { id }); toast('Duplicated.', 'success'); renderList(target, settings); }
      catch (e) { toast(e.message, 'error'); }
    });
    card.querySelector('[data-del]').addEventListener('click', async () => {
      const ok = await confirmModal({
        title: 'Delete template?',
        message: `“${name}” will be permanently removed. This can't be undone.`,
        confirmLabel: 'Delete',
        danger: true,
      });
      if (!ok) return;
      try { await api.post('/templates/delete', { id }); toast('Template deleted.', 'success'); renderList(target, settings); }
      catch (e) { toast(e.message, 'error'); }
    });
  });
}

function blankModel(settings) {
  const blocks = [];
  if (settings.brand_logo) blocks.push({ type: 'logo', src: settings.brand_logo, width: 140, align: 'left' });
  blocks.push({ type: 'heading', text: 'Hi {{Name}},' });
  blocks.push({ type: 'body', text: 'Write your message here.' });
  blocks.push({ type: 'button', label: 'Learn more', url: 'https://' });
  blocks.push({ type: 'footer', text: settings.brand_footer || '© {{Company}}. All rights reserved.' });
  return { brand: { primary: settings.brand_primary_color || '#1A1A1A', bg: '#F8F7F5' }, blocks };
}

async function openEditor(target, settings, id) {
  let tpl = { id: 0, name: '', subject: '', blocks: blankModel(settings) };
  if (id) {
    target.innerHTML = loaderHTML();
    try { tpl = await api.get(`/templates/get?id=${id}`); }
    catch (e) { toast(e.message, 'error'); return; }
  }

  target.innerHTML = `
    <div class="page-head">
      <div class="page-head__title">
        <a href="/templates" data-link class="muted" style="font-size:14px"><i class="ph ph-arrow-left"></i> Templates</a>
        <h2>${id ? 'Edit template' : 'New template'}</h2>
      </div>
      <button class="btn btn--dark" id="save-tpl"><i class="ph ph-check"></i> Save</button>
    </div>
    <div class="split">
      <div class="stack" style="gap:20px">
        <section class="editor-card">
          <div class="editor-card__head"><i class="ph ph-sliders-horizontal"></i> Email details</div>
          <div class="stack" style="gap:16px">
            <div class="grid grid--2">
              <label class="field"><span class="field__label">Template name</span>
                <input class="input" id="tpl-name" placeholder="e.g. Welcome email" value="${(tpl.name || '').replace(/"/g, '&quot;')}"></label>
              <label class="field"><span class="field__label">Subject line</span>
                <input class="input" id="tpl-subject" placeholder="e.g. Welcome, {{Name}}" value="${(tpl.subject || '').replace(/"/g, '&quot;')}"></label>
            </div>
            <label class="field"><span class="field__label">Preheader</span>
              <input class="input" id="tpl-preheader" placeholder="Short inbox preview text" value="${(tpl.blocks?.preheader || '').replace(/"/g, '&quot;')}">
              <span class="field__hint">Inbox preview text shown after the subject. Hidden in the email body.</span></label>
          </div>
        </section>
        <div id="editor-host"></div>
      </div>
      <div id="preview-host" class="preview-sticky"></div>
    </div>`;

  const preview = createPreview('Live preview');
  target.querySelector('#preview-host').appendChild(preview.el);

  const refresh = debounce(async (model) => {
    try {
      const sampleVars = {}; // preview shows placeholders for unknown vars
      const res = await api.post('/compose/preview', { blocks: model, vars: sampleVars });
      preview.setHtml(res.html);
    } catch { /* ignore transient preview errors */ }
  }, 250);

  const editor = createBlockEditor(tpl.blocks, (model) => refresh(model));
  target.querySelector('#editor-host').appendChild(editor.el);
  refresh(editor.getModel());

  const saveBtn = target.querySelector('#save-tpl');
  saveBtn.addEventListener('click', async () => {
    const name = target.querySelector('#tpl-name').value.trim();
    const subject = target.querySelector('#tpl-subject').value.trim();
    if (!name) { toast('Give the template a name.', 'error'); target.querySelector('#tpl-name').focus(); return; }
    const model = editor.getModel();
    model.preheader = target.querySelector('#tpl-preheader').value.trim();
    saveBtn.disabled = true;
    const old = saveBtn.innerHTML;
    saveBtn.innerHTML = '<span class="spinner"></span> Saving…';
    try {
      const res = await api.post('/templates/save', { id: tpl.id || 0, name, subject, blocks: model });
      tpl.id = res.id;
      toast('Template saved.', 'success');
      renderList(target, settings);
    } catch (e) {
      toast(e.message, 'error');
      saveBtn.disabled = false;
      saveBtn.innerHTML = old;
    }
  });
}
