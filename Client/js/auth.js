'use strict';

(function initAuthUi() {
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const panelLogin = document.getElementById('panel-login');
  const panelRegister = document.getElementById('panel-register');
  const status = document.getElementById('auth-status');

  function showTab(which) {
    const login = which === 'login';
    tabLogin.setAttribute('aria-selected', String(login));
    tabRegister.setAttribute('aria-selected', String(!login));
    panelLogin.classList.toggle('hidden', !login);
    panelRegister.classList.toggle('hidden', login);
  }

  tabLogin.addEventListener('click', () => showTab('login'));
  tabRegister.addEventListener('click', () => showTab('register'));

  document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    status.className = 'msg msg-info';
    status.textContent = 'Login API not connected yet (Day 2). Open the dashboard preview to continue.';
  });

  document.getElementById('register-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const form = e.target;
    const password = form.password.value;
    const confirm = form.confirm.value;
    if (password !== confirm) {
      status.className = 'msg msg-error';
      status.textContent = 'Passwords do not match.';
      return;
    }
    status.className = 'msg msg-info';
    status.textContent = 'Registration API not connected yet (Day 2).';
  });
})();
