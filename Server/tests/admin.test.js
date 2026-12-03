const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startBananaMock, bootApp, closeAll, client, register } = require('./helpers');
const { ensureAdminUser } = require('../src/services/auth.service');

describe('admin authorisation', () => {
  let mock;
  let app;

  before(async () => {
    mock = await startBananaMock();
    app = await bootApp(mock.url);
    await ensureAdminUser('admin123');
  });

  after(() => closeAll(app, mock));

  it('blocks a player from the admin user list', async () => {
    const player = client(app.base);
    await register(player, `user${Date.now()}`);
    const res = await player.request('/api/admin/users');
    assert.equal(res.status, 403);
  });

  it('lets the admin list users', async () => {
    const admin = client(app.base);
    const login = await admin.request('/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: 'admin123' },
    });
    assert.equal(login.status, 200);
    assert.equal(login.data.user.role, 'admin');
    const res = await admin.request('/api/admin/users');
    assert.equal(res.status, 200);
    assert.ok(res.data.users.some((row) => row.username === 'admin' && row.role === 'admin'));
  });

  it('lets the admin suspend and delete a player', async () => {
    const name = `ban${Date.now()}`;
    const victim = client(app.base);
    await register(victim, name);

    const admin = client(app.base);
    await admin.request('/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: 'admin123' },
    });

    const users = await admin.request('/api/admin/users');
    const row = users.data.users.find((item) => item.username === name);
    assert.ok(row);

    const paused = await admin.request(`/api/admin/users/${row.id}/status`, {
      method: 'PATCH',
      body: { suspended: true },
    });
    assert.equal(paused.status, 200);

    victim.resetCookie();
    const blocked = await victim.request('/api/auth/login', {
      method: 'POST',
      body: { username: name, password: 'secret1' },
    });
    assert.equal(blocked.status, 403);

    const gone = await admin.request(`/api/admin/users/${row.id}`, { method: 'DELETE' });
    assert.equal(gone.status, 200);

    const stats = await admin.request('/api/admin/stats');
    assert.equal(stats.status, 200);
    assert.ok(stats.data.stats);
  });
});
