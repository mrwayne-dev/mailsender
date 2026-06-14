/**
 * block-editor.js — block-based email editor.
 *
 *   const editor = createBlockEditor(model, onChange);
 *   container.appendChild(editor.el);
 *   editor.getModel();   // { brand:{...}, blocks:[...] }
 *
 * onChange(model) fires on every edit (used to drive the live preview).
 */
import { el } from '../utils/dom.js';

const COMMON_VARS = ['Name', 'FirstName', 'Company', 'Email'];

const BLOCK_DEFS = {
  logo:    { label: 'Logo',     icon: 'ph-image',              desc: 'Brand image at the top' },
  eyebrow: { label: 'Eyebrow',  icon: 'ph-tag',               desc: 'Small label above a heading' },
  heading: { label: 'Heading',  icon: 'ph-text-h',            desc: 'Title or section heading' },
  body:    { label: 'Body text', icon: 'ph-text-align-left',   desc: 'A paragraph of text' },
  list:    { label: 'List',     icon: 'ph-list-bullets',      desc: 'A bulleted list' },
  button:  { label: 'Button',   icon: 'ph-cursor-click',      desc: 'A call-to-action button' },
  callout: { label: 'Callout',  icon: 'ph-chat-centered-text', desc: 'A highlighted note box' },
  divider: { label: 'Divider',  icon: 'ph-minus',             desc: 'A horizontal line' },
  spacer:  { label: 'Spacer',   icon: 'ph-arrows-out-line-vertical', desc: 'Vertical spacing' },
  footer:  { label: 'Footer',   icon: 'ph-article',           desc: 'Fine print at the bottom' },
};

function defaultBlock(type) {
  switch (type) {
    case 'logo':    return { type, src: '', width: 140, align: 'center' };
    case 'eyebrow': return { type, text: 'EYEBROW' };
    case 'heading': return { type, text: 'Hi {{Name}},', level: 1 };
    case 'body':    return { type, text: 'Write your message here.' };
    case 'list':    return { type, text: 'First item\nSecond item\nThird item' };
    case 'button':  return { type, label: 'Learn more', url: 'https://' };
    case 'callout': return { type, title: 'Tip', text: 'Something worth highlighting.' };
    case 'divider': return { type };
    case 'spacer':  return { type, height: 24 };
    case 'footer':  return { type, text: '© {{Company}}. All rights reserved.' };
    default:        return { type };
  }
}

export function createBlockEditor(initial, onChange) {
  const model = {
    brand: { primary: '#1A1A1A', bg: '#F8F7F5', ...(initial?.brand || {}) },
    blocks: Array.isArray(initial?.blocks) ? structuredClone(initial.blocks) : [],
  };

  let lastFocused = null; // track focused text field for variable insertion

  const node = el(`
    <div class="editor stack" style="gap:20px">

      <section class="editor-card">
        <div class="editor-card__head"><i class="ph ph-palette"></i> Branding</div>
        <div class="row" style="gap:24px;flex-wrap:wrap">
          <div class="swatch">
            <span class="field__hint">Primary color</span>
            <span class="color-input">
              <input type="color" data-brand="primary" value="${model.brand.primary}">
              <code class="swatch__hex" data-hex="primary">${model.brand.primary}</code>
            </span>
          </div>
          <div class="swatch">
            <span class="field__hint">Background</span>
            <span class="color-input">
              <input type="color" data-brand="bg" value="${model.brand.bg}">
              <code class="swatch__hex" data-hex="bg">${model.brand.bg}</code>
            </span>
          </div>
        </div>
      </section>

      <section class="editor-card">
        <div class="editor-card__head"><i class="ph ph-stack"></i> Content blocks</div>

        <div class="var-bar">
          <span class="var-bar__label"><i class="ph ph-brackets-curly"></i> Personalization</span>
          <div class="var-chips" id="var-chips">
            ${COMMON_VARS.map((v) => `<button type="button" class="var-chip" data-var="${v}">{{${v}}}</button>`).join('')}
          </div>
          <span class="field__hint">Click into a text field, then a tag to insert it.</span>
        </div>

        <div class="blocks" id="blocks"></div>

        <div class="add-block">
          <button type="button" class="btn btn--ghost btn--block" id="add-toggle">
            <i class="ph ph-plus"></i> Add a block
          </button>
          <div class="add-menu" id="add-menu" hidden>
            ${Object.entries(BLOCK_DEFS).map(([t, d]) => `
              <button type="button" class="add-menu__item" data-add="${t}">
                <span class="add-menu__icon"><i class="ph ${d.icon}"></i></span>
                <span class="add-menu__text"><strong>${d.label}</strong><small>${d.desc}</small></span>
              </button>`).join('')}
          </div>
        </div>
      </section>
    </div>`);

  const blocksHost = node.querySelector('#blocks');

  function emit() { onChange?.(getModel()); }
  function getModel() { return structuredClone(model); }

  function trackFocus(input) {
    input.addEventListener('focus', () => { lastFocused = input; });
  }

  function renderBlocks() {
    blocksHost.innerHTML = '';
    if (!model.blocks.length) {
      blocksHost.appendChild(el(`
        <div class="blocks-empty">
          <i class="ph ph-stack-simple"></i>
          <p>No blocks yet.</p>
          <p class="field__hint">Use “Add a block” below to start building your email.</p>
        </div>`));
      return;
    }
    model.blocks.forEach((block, i) => blocksHost.appendChild(renderBlock(block, i)));
  }

  function renderBlock(block, index) {
    const def = BLOCK_DEFS[block.type] || { label: block.type, icon: 'ph-square' };
    const isFirst = index === 0;
    const isLast = index === model.blocks.length - 1;
    const wrap = el(`
      <div class="block">
        <div class="block__head">
          <span class="block__name"><i class="ph ${def.icon}"></i> ${def.label}</span>
          <span class="block__actions">
            <button type="button" class="iconbtn" data-move="-1" title="Move up" ${isFirst ? 'disabled' : ''}><i class="ph ph-arrow-up"></i></button>
            <button type="button" class="iconbtn" data-move="1" title="Move down" ${isLast ? 'disabled' : ''}><i class="ph ph-arrow-down"></i></button>
            <button type="button" class="iconbtn iconbtn--danger" data-remove title="Remove block"><i class="ph ph-trash"></i></button>
          </span>
        </div>
        <div class="block__fields"></div>
      </div>`);

    buildFields(wrap.querySelector('.block__fields'), block);

    wrap.querySelector('[data-move="-1"]').addEventListener('click', () => move(index, -1));
    wrap.querySelector('[data-move="1"]').addEventListener('click', () => move(index, 1));
    wrap.querySelector('[data-remove]').addEventListener('click', () => remove(index));
    return wrap;
  }

  function buildFields(host, block) {
    const addText = (key, label, area = false, hint = '') => {
      const tag = area ? 'textarea' : 'input';
      const cls = area ? 'textarea' : 'input';
      const f = el(`<label class="field"><span class="field__label">${label}</span>
        <${tag} class="${cls}"></${tag}>${hint ? `<span class="field__hint">${hint}</span>` : ''}</label>`);
      const input = f.querySelector(area ? 'textarea' : 'input');
      input.value = block[key] ?? '';
      input.addEventListener('input', () => { block[key] = input.value; emit(); });
      trackFocus(input);
      host.appendChild(f);
    };

    switch (block.type) {
      case 'logo': {
        const f = el(`<div class="field"><span class="field__label">Logo image</span>
          <div class="row" style="align-items:center;gap:12px">
            <img alt="" style="height:36px;border-radius:4px;${block.src ? '' : 'display:none'}">
            <button type="button" class="btn btn--ghost btn--sm" data-upload><i class="ph ph-upload-simple"></i> Upload</button>
            <input class="input" placeholder="or paste an image URL" style="flex:1;min-width:160px">
            <input type="file" accept="image/*" hidden>
          </div></div>`);
        const img = f.querySelector('img');
        const urlInput = f.querySelector('input.input');
        const file = f.querySelector('input[type=file]');
        urlInput.value = block.src || '';
        if (block.src) img.src = block.src;
        urlInput.addEventListener('input', () => {
          block.src = urlInput.value; img.src = block.src; img.style.display = block.src ? '' : 'none'; emit();
        });
        f.querySelector('[data-upload]').addEventListener('click', () => file.click());
        file.addEventListener('change', async () => {
          if (!file.files[0]) return;
          const { api } = await import('../utils/api.js');
          const fd = new FormData(); fd.append('file', file.files[0]);
          try {
            const res = await api.upload('/upload', fd);
            block.src = res.url; urlInput.value = res.url; img.src = res.url; img.style.display = ''; emit();
            const { toast } = await import('./toast.js'); toast('Logo uploaded.', 'success');
          } catch (e) {
            const { toast } = await import('./toast.js'); toast(e.message, 'error');
          }
        });
        host.appendChild(f);

        const w = el(`<label class="field"><span class="field__label">Width (px)</span>
          <input class="input" type="number" min="40" max="600"></label>`);
        const wi = w.querySelector('input'); wi.value = block.width ?? 140;
        wi.addEventListener('input', () => { block.width = parseInt(wi.value, 10) || 140; emit(); });
        host.appendChild(w);
        break;
      }
      case 'eyebrow': addText('text', 'Eyebrow label'); break;
      case 'heading': {
        addText('text', 'Heading text');
        const f = el(`<label class="field"><span class="field__label">Size</span>
          <select class="select">
            <option value="1">Large (H1)</option>
            <option value="2">Medium (H2)</option>
          </select></label>`);
        const sel = f.querySelector('select');
        sel.value = String(block.level ?? 1);
        sel.addEventListener('change', () => { block.level = parseInt(sel.value, 10) || 1; emit(); });
        host.appendChild(f);
        break;
      }
      case 'body':    addText('text', 'Body text', true); break;
      case 'list':    addText('text', 'List items', true, 'One item per line.'); break;
      case 'button':
        addText('label', 'Button label');
        addText('url', 'Button link (URL)');
        break;
      case 'callout':
        addText('title', 'Callout title (optional)');
        addText('text', 'Callout text', true);
        break;
      case 'footer':  addText('text', 'Footer text', true); break;
      case 'spacer': {
        const f = el(`<label class="field"><span class="field__label">Height (px)</span>
          <input class="input" type="number" min="4" max="120"></label>`);
        const i = f.querySelector('input'); i.value = block.height ?? 24;
        i.addEventListener('input', () => { block.height = parseInt(i.value, 10) || 24; emit(); });
        host.appendChild(f);
        break;
      }
      case 'divider':
        host.appendChild(el('<p class="field__hint">A horizontal line — no settings.</p>'));
        break;
    }
  }

  function move(index, dir) {
    const j = index + dir;
    if (j < 0 || j >= model.blocks.length) return;
    [model.blocks[index], model.blocks[j]] = [model.blocks[j], model.blocks[index]];
    renderBlocks(); emit();
  }
  function remove(index) { model.blocks.splice(index, 1); renderBlocks(); emit(); }
  function add(type) {
    model.blocks.push(defaultBlock(type));
    renderBlocks(); emit();
    blocksHost.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Brand color inputs + live hex labels
  node.querySelectorAll('[data-brand]').forEach((input) => {
    input.addEventListener('input', () => {
      model.brand[input.dataset.brand] = input.value;
      const hex = node.querySelector(`[data-hex="${input.dataset.brand}"]`);
      if (hex) hex.textContent = input.value;
      emit();
    });
  });

  // Add-block popover
  const addToggle = node.querySelector('#add-toggle');
  const addMenu = node.querySelector('#add-menu');
  const addWrap = node.querySelector('.add-block');
  function closeMenu() { addMenu.hidden = true; addToggle.classList.remove('is-open'); document.removeEventListener('click', onOutside, true); }
  function openMenu() { addMenu.hidden = false; addToggle.classList.add('is-open'); document.addEventListener('click', onOutside, true); }
  function onOutside(e) { if (!addWrap.contains(e.target)) closeMenu(); }
  addToggle.addEventListener('click', (e) => { e.stopPropagation(); addMenu.hidden ? openMenu() : closeMenu(); });
  addMenu.querySelectorAll('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => { add(btn.dataset.add); closeMenu(); });
  });

  // Variable chips → insert into last-focused text field
  node.querySelectorAll('[data-var]').forEach((chip) => {
    chip.addEventListener('mousedown', (e) => e.preventDefault()); // keep focus
    chip.addEventListener('click', () => {
      const token = `{{${chip.dataset.var}}}`;
      if (!lastFocused) { import('./toast.js').then((m) => m.toast('Click into a text field first.', 'info')); return; }
      const start = lastFocused.selectionStart ?? lastFocused.value.length;
      const end = lastFocused.selectionEnd ?? lastFocused.value.length;
      lastFocused.value = lastFocused.value.slice(0, start) + token + lastFocused.value.slice(end);
      lastFocused.dispatchEvent(new Event('input', { bubbles: true }));
      lastFocused.focus();
      const pos = start + token.length;
      lastFocused.setSelectionRange(pos, pos);
    });
  });

  renderBlocks();
  return { el: node, getModel };
}
