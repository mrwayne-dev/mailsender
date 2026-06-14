/**
 * settings.js — SMTP/IMAP credentials, brand defaults, save-to-Sent toggle,
 * and a send-test-email action.
 */
import { api } from '../../utils/api.js';
import { toast } from '../../components/toast.js';
import { loaderHTML } from '../../components/loader.js';

export default async function render(target) {
  target.innerHTML = loaderHTML();

  let s;
  try {
    s = await api.get('/settings/get');
  } catch (e) {
    target.innerHTML = `<p class="muted">${e.message}</p>`;
    return;
  }

  const pwPlaceholder = (set) => set ? '•••••••• (unchanged)' : 'Not set';

  target.innerHTML = `
    <div class="page-head">
      <div class="page-head__title"><h2>Settings</h2><p>Mailbox, brand defaults, and delivery.</p></div>
      <button class="btn btn--dark" id="save-all"><i class="ph ph-check"></i> Save changes</button>
    </div>

    <form id="settings-form" class="stack" style="gap:24px">

      <section class="card card--pad-lg">
        <div class="card__title">Brand defaults</div>
        <p class="muted" style="margin-bottom:20px">Applied to new templates and the test email.</p>
        <div class="grid grid--2">
          <label class="field"><span class="field__label">Default sender name</span>
            <input class="input" name="default_sender_name" value="${attr(s.default_sender_name)}"></label>
          <label class="field"><span class="field__label">Reply-to address</span>
            <input class="input" name="reply_to" type="email" value="${attr(s.reply_to)}">
            <span class="field__hint">Where replies land when a recipient hits “Reply”. Leave blank to use the sending address.</span></label>
          <label class="field"><span class="field__label">Primary color</span>
            <span class="color-input">
              <input type="color" name="brand_primary_color" value="${attr(s.brand_primary_color || '#1A1A1A')}">
              <input class="input" id="brand-color-text" value="${attr(s.brand_primary_color || '#1A1A1A')}" style="max-width:120px">
            </span></label>
          <label class="field"><span class="field__label">Daily send quota</span>
            <input class="input" name="daily_quota" type="number" min="0" value="${attr(s.daily_quota)}"></label>
        </div>
        <div class="grid grid--2" style="margin-top:20px">
          <div class="field"><span class="field__label">Brand logo</span>
            <div class="row" style="align-items:center;gap:12px">
              <img id="logo-preview" src="${attr(s.brand_logo)}" alt="" style="height:36px;${s.brand_logo ? '' : 'display:none'}">
              <input type="hidden" name="brand_logo" value="${attr(s.brand_logo)}">
              <button type="button" class="btn btn--ghost btn--sm" id="logo-btn"><i class="ph ph-upload-simple"></i> Upload</button>
              <input type="file" id="logo-file" accept="image/*" hidden>
            </div>
          </div>
          <label class="field"><span class="field__label">Footer text</span>
            <textarea class="textarea" name="brand_footer" style="min-height:80px">${text(s.brand_footer)}</textarea></label>
        </div>
      </section>

      <section class="card card--pad-lg">
        <div class="card__title">Spacemail SMTP (sending)</div>
        <div class="grid grid--2" style="margin-top:16px">
          <label class="field"><span class="field__label">Host</span>
            <input class="input" name="smtp_host" value="${attr(s.smtp_host)}"></label>
          <label class="field"><span class="field__label">Port</span>
            <input class="input" name="smtp_port" type="number" value="${attr(s.smtp_port)}"></label>
          <label class="field"><span class="field__label">Encryption</span>
            ${encSelect('smtp_encryption', s.smtp_encryption)}</label>
          <label class="field"><span class="field__label">From address</span>
            <input class="input" name="smtp_from" type="email" value="${attr(s.smtp_from)}"></label>
          <label class="field"><span class="field__label">Username</span>
            <input class="input" name="smtp_user" value="${attr(s.smtp_user)}"></label>
          <label class="field"><span class="field__label">Password</span>
            <input class="input" name="smtp_pass" type="password" placeholder="${attr(pwPlaceholder(s.smtp_pass_set))}"></label>
        </div>
      </section>

      <section class="card card--pad-lg">
        <div class="row row--between" style="margin-bottom:16px">
          <div class="card__title" style="margin:0">Spacemail IMAP (Sent copies)</div>
          <label class="switch">
            <input type="checkbox" name="save_to_sent" ${Number(s.save_to_sent) ? 'checked' : ''}>
            <span class="switch__track"></span>
            <span class="field__label">Save sent emails to Sent folder</span>
          </label>
        </div>
        <div class="grid grid--2">
          <label class="field"><span class="field__label">Host</span>
            <input class="input" name="imap_host" value="${attr(s.imap_host)}"></label>
          <label class="field"><span class="field__label">Port</span>
            <input class="input" name="imap_port" type="number" value="${attr(s.imap_port)}"></label>
          <label class="field"><span class="field__label">Encryption</span>
            ${encSelect('imap_encryption', s.imap_encryption)}</label>
          <label class="field"><span class="field__label">Sent folder name</span>
            <input class="input" name="imap_sent_folder" value="${attr(s.imap_sent_folder || 'Sent')}"></label>
          <label class="field"><span class="field__label">Username</span>
            <input class="input" name="imap_user" value="${attr(s.imap_user)}"></label>
          <label class="field"><span class="field__label">Password</span>
            <input class="input" name="imap_pass" type="password" placeholder="${attr(pwPlaceholder(s.imap_pass_set))}"></label>
        </div>
      </section>

      <section class="card card--pad-lg">
        <div class="row row--between">
          <div><div class="card__title" style="margin:0">Send a test email</div>
            <p class="muted">Delivers a branded test to yourself using the saved settings.</p></div>
          <button type="button" class="btn btn--ghost" id="test-btn"><i class="ph ph-paper-plane-tilt"></i> Send test</button>
        </div>
      </section>
    </form>`;

  // Color text/picker sync
  const colorPicker = target.querySelector('input[name="brand_primary_color"]');
  const colorText = target.querySelector('#brand-color-text');
  colorPicker.addEventListener('input', () => { colorText.value = colorPicker.value; });
  colorText.addEventListener('change', () => { colorPicker.value = colorText.value; });

  // Logo upload
  const logoBtn = target.querySelector('#logo-btn');
  const logoFile = target.querySelector('#logo-file');
  const logoPreview = target.querySelector('#logo-preview');
  const logoInput = target.querySelector('input[name="brand_logo"]');
  logoBtn.addEventListener('click', () => logoFile.click());
  logoFile.addEventListener('change', async () => {
    if (!logoFile.files[0]) return;
    const fd = new FormData(); fd.append('file', logoFile.files[0]);
    try {
      const res = await api.upload('/upload', fd);
      logoInput.value = res.url;
      logoPreview.src = res.url; logoPreview.style.display = '';
      toast('Logo uploaded.', 'success');
    } catch (e) { toast(e.message, 'error'); }
  });

  // Save
  const form = target.querySelector('#settings-form');
  async function save() {
    const fd = new FormData(form);
    const body = Object.fromEntries(fd);
    body.save_to_sent = form.querySelector('[name="save_to_sent"]').checked ? 1 : 0;
    if (!body.smtp_pass) delete body.smtp_pass;
    if (!body.imap_pass) delete body.imap_pass;
    try { await api.post('/settings/save', body); toast('Settings saved.', 'success'); }
    catch (e) { toast(e.message, 'error'); }
  }
  target.querySelector('#save-all').addEventListener('click', save);

  // Test
  target.querySelector('#test-btn').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true; const old = btn.innerHTML; btn.innerHTML = '<span class="spinner"></span> Sending…';
    try {
      const res = await api.post('/settings/test-email', {});
      toast(`Test sent to ${res.sentTo}${res.savedToSent ? ' (copied to Sent)' : ''}.`, 'success');
    } catch (err) { toast(err.message, 'error'); }
    finally { btn.disabled = false; btn.innerHTML = old; }
  });
}

function attr(v) { return String(v ?? '').replace(/"/g, '&quot;'); }
function text(v) { return String(v ?? '').replace(/</g, '&lt;'); }
function encSelect(name, val) {
  const opts = ['ssl', 'tls'].map((o) =>
    `<option value="${o}" ${val === o ? 'selected' : ''}>${o.toUpperCase()}</option>`).join('');
  return `<select class="select" name="${name}">${opts}</select>`;
}
