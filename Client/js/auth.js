// Nav, account menu, and login/register. Unauthenticated players are sent to login.
import { authApi } from './api.js';
import { $, isMuted, setMuted, sound } from './ui-sound.js';

export { $ };

function navHtml(user) {
  const play = `<a href="/index.html">Play</a>`;
  const board = `<a href="/pages/leaderboard.html">Leaderboard</a>`;
  const mute = `<button type="button" class="icon-btn" id="btn-mute">${isMuted() ? 'Sound off' : 'Sound on'}</button>`;
  if (!user) {
    return `${play}${board}<a href="/pages/login.html">Log in</a><a href="/pages/register.html">Register</a>${mute}`;
  }
  const initial = user.username.slice(0, 1).toUpperCase();
  return `${play}${board}${mute}
    <div class="account" id="account">
      <button type="button" class="account-btn" id="account-btn" aria-haspopup="true">
        <span class="avatar">${initial}</span>
        <span>${user.username}</span>
      </button>
      <div class="account-menu">
        <a href="/pages/profile.html">Profile</a>
        <button type="button" id="btn-logout">Log out</button>
      </div>
    </div>`;
}

export async function renderNav({ requireAuth = false, allowGuestPages = false } = {}) {
  const host = document.querySelector('#nav');
  let user = null;
  try {
    const data = await authApi.me();
    user = data.user;
  } catch {
    user = null;
  }

  const onAuthPage = /login|register/.test(location.pathname);
  if (requireAuth && !user && !onAuthPage) {
    location.href = '/pages/login.html';
    return null;
  }
  if (user && onAuthPage && !allowGuestPages) {
    location.href = '/index.html';
    return user;
  }

  if (host) {
    host.innerHTML = navHtml(user);
    document.querySelector('#btn-logout')?.addEventListener('click', async () => {
      await authApi.logout();
      location.href = '/pages/login.html';
    });
    document.querySelector('#btn-mute')?.addEventListener('click', () => {
      setMuted(!isMuted());
      renderNav({ requireAuth, allowGuestPages });
    });
    const account = document.querySelector('#account');
    document.querySelector('#account-btn')?.addEventListener('click', (event) => {
      event.stopPropagation();
      account?.classList.toggle('open');
    });
    document.addEventListener('click', () => account?.classList.remove('open'));
  }
  return user;
}

export function bindAuthForm(mode) {
  const form = document.querySelector('#auth-form');
  const feedback = document.querySelector('#feedback');
  if (!form) return;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    sound.click();
    feedback.className = 'feedback';
    const payload = Object.fromEntries(new FormData(form).entries());
    try {
      if (mode === 'register') await authApi.register(payload);
      else await authApi.login({ username: payload.username, password: payload.password });
      location.href = '/index.html';
    } catch (error) {
      feedback.className = 'feedback show error';
      feedback.textContent = error.message;
    }
  });
}
