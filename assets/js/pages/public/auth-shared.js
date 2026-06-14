/**
 * auth-shared.js — shared bits for the login and register pages:
 * the Crestmark video hero, a password field with a show/hide toggle, and
 * the toggle wiring.
 */

const VIDEO = 'https://videos.pexels.com/video-files/5601649/5601649-uhd_2560_1440_25fps.mp4';

/** Render the hero shell with `bodyHtml` inside, return the content node. */
export function renderHero(target, heading, sub, bodyHtml) {
  target.innerHTML = `
    <section class="hero">
      <video class="hero__video" autoplay muted loop playsinline poster="">
        <source src="${VIDEO}" type="video/mp4">
      </video>
      <div class="hero__scrim"></div>
      <div class="hero__content">
        <div class="stack" style="gap:24px">
          <div>
            <div style="display:flex;align-items:center;gap:8px;color:#fff;font-size:20px;font-weight:600;margin-bottom:16px">
              <i class="ph-fill ph-paper-plane-tilt"></i> Mailsender
            </div>
            <h2 style="color:#fff;font-size:32px">${heading}</h2>
            <p style="color:rgba(255,255,255,0.75);margin-top:8px">${sub}</p>
          </div>
          ${bodyHtml}
        </div>
      </div>
    </section>`;
  return target.querySelector('.hero__content');
}

/** Markup for a labelled password input with a show/hide toggle. */
export function passwordField(label, { name = 'password', autocomplete = 'current-password', minlength = 0 } = {}) {
  return `
    <label class="field field--on-dark">
      <span class="field__label">${label}</span>
      <div class="pw-wrap">
        <input class="input" type="password" name="${name}" autocomplete="${autocomplete}"
               ${minlength ? `minlength="${minlength}"` : ''} required>
        <button type="button" class="pw-toggle" data-pw-toggle aria-label="Show password">
          <i class="ph ph-eye"></i>
        </button>
      </div>
    </label>`;
}

/** Wire every [data-pw-toggle] within `root` to show/hide its sibling input. */
export function wirePasswordToggles(root) {
  root.querySelectorAll('[data-pw-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = btn.parentElement.querySelector('input');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.querySelector('i').className = show ? 'ph ph-eye-slash' : 'ph ph-eye';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
  });
}
