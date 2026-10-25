'use strict';

// Login / register page behaviour (tabs + form submit → API).
(function initAuthUi() {
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const panelLogin = document.getElementById('panel-login');
  const panelRegister = document.getElementById('panel-register');
  const status = document.getElementById('auth-status');

  function setStatus(type, message) {
    status.className = `msg msg-${type}`;
    status.textContent = message;
  }

  function showTab(which) {
    const login = which === 'login';
    tabLogin.setAttribute('aria-selected', String(login));
    tabRegister.setAttribute('aria-selected', String(!login));
    panelLogin.classList.toggle('hidden', !login);
    panelRegister.classList.toggle('hidden', login);
  }

  function setBusy(form, busy) {
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = busy;
  }

  tabLogin.addEventListener('click', () => showTab('login'));
  tabRegister.addEventListener('click', () => showTab('register'));

  async function redirectIfLoggedIn() {
    try {
      await window.api.get('/api/auth/me');
      window.location.href = '/dashboard.html';
    } catch {
      // stay on auth page
    }
  }

  // preventDefault stops a normal page reload; we talk to Express with fetch instead.
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    setBusy(form, true);
    setStatus('info', 'Signing in…');
    try {
      await window.api.ensureCsrf();
      const data = await window.api.post('/api/auth/login', {
        email: form.email.value,
        password: form.password.value,
      });
      window.api.setCsrf(data.csrfToken);
      window.location.href = '/dashboard.html';
    } catch (err) {
      setStatus('error', err.message || 'Sign in failed');
      setBusy(form, false);
    }
  });

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    if (form.password.value !== form.confirm.value) {
      setStatus('error', 'Passwords do not match.');
      return;
    }
    setBusy(form, true);
    setStatus('info', 'Creating account…');
    try {
      await window.api.ensureCsrf();
      const data = await window.api.post('/api/auth/register', {
        email: form.email.value,
        password: form.password.value,
      });
      window.api.setCsrf(data.csrfToken);
      window.location.href = '/dashboard.html';
    } catch (err) {
      setStatus('error', err.message || 'Registration failed');
      setBusy(form, false);
    }
  });

  window.api
    .ensureCsrf()
    .then(() => {
      setStatus('info', 'Ready — register or sign in to open your dashboard.');
      return redirectIfLoggedIn();
    })
    .catch(() => {
      setStatus('error', 'Cannot reach server. Run npm start in Server/.');
    });
})();
