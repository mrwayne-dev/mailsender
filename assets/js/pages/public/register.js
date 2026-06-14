/**
 * register.js — account creation page (invite-code gated, Crestmark video hero).
 */
import { api } from '../../utils/api.js';
import { setAuth, navigate } from '../../router.js';
import { toast } from '../../components/toast.js';
import { renderHero, passwordField, wirePasswordToggles } from './auth-shared.js';

export default function render(target) {
  const body = `
    <form id="auth-form" class="stack" style="gap:16px">
      <label class="field field--on-dark">
        <span class="field__label">Email</span>
        <input class="input" type="email" name="email" autocomplete="username" required>
      </label>
      ${passwordField('Password', { name: 'password', autocomplete: 'new-password', minlength: 8 })}
      <p class="field__hint" style="color:rgba(255,255,255,0.6);margin-top:-8px">At least 8 characters.</p>
      <label class="field field--on-dark">
        <span class="field__label">Invite code</span>
        <input class="input" type="text" name="invite_code" autocomplete="off" required>
      </label>
      <button class="btn btn--white btn--block" type="submit" id="auth-submit">Create account</button>
      <p style="color:rgba(255,255,255,0.75);font-size:14px;text-align:center">
        Already have an account?
        <a href="/login" data-link style="color:#fff;text-decoration:underline">Sign in</a>
      </p>
    </form>`;

  const content = renderHero(target, 'Create your account', 'Set up an account to start sending.', body);
  wirePasswordToggles(content);

  const form = content.querySelector('#auth-form');
  const submit = content.querySelector('#auth-submit');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    submit.innerHTML = '<span class="spinner"></span>';
    try {
      const res = await api.post('/auth/register', data);
      setAuth({ authenticated: true, email: res.email });
      navigate('/dashboard', true);
    } catch (err) {
      toast(err.message || 'Could not create account.', 'error');
      submit.disabled = false;
      submit.textContent = 'Create account';
    }
  });
}
