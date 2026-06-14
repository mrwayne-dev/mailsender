/**
 * login.js — sign-in page (Crestmark video hero).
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
      ${passwordField('Password', { autocomplete: 'current-password' })}
      <button class="btn btn--white btn--block" type="submit" id="auth-submit">Sign in</button>
      <p style="color:rgba(255,255,255,0.75);font-size:14px;text-align:center">
        Don't have an account?
        <a href="/register" data-link style="color:#fff;text-decoration:underline">Create one</a>
      </p>
    </form>`;

  const content = renderHero(target, 'Welcome back', 'Sign in to send personalized, branded email.', body);
  wirePasswordToggles(content);

  const form = content.querySelector('#auth-form');
  const submit = content.querySelector('#auth-submit');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    submit.disabled = true;
    submit.innerHTML = '<span class="spinner"></span>';
    try {
      const res = await api.post('/auth/login', data);
      setAuth({ authenticated: true, email: res.email });
      navigate('/dashboard', true);
    } catch (err) {
      toast(err.message || 'Sign in failed.', 'error');
      submit.disabled = false;
      submit.textContent = 'Sign in';
    }
  });
}
