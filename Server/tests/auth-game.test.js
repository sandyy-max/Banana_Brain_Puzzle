const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startBananaMock, bootApp, closeAll, client, register } = require('./helpers');

describe('auth and game flow', () => {
  let mock;
  let app;
  let api;

  before(async () => {
    mock = await startBananaMock();
    app = await bootApp(mock.url);
    api = client(app.base);
  });

  after(() => closeAll(app, mock));

  it('registers and allows history', async () => {
    const guestHistory = await api.request('/api/game/history');
    assert.equal(guestHistory.status, 401);

    const unique = `player${Date.now()}`;
    const registered = await register(api, unique);
    assert.equal(registered.status, 201);

    const me = await api.request('/api/auth/me');
    assert.equal(me.data.user.username, unique);

    const history = await api.request('/api/game/history');
    assert.equal(history.status, 200);
  });

  it('rejects a weak password', async () => {
    const res = await client(app.base).request('/api/auth/register', {
      method: 'POST',
      body: { username: 'ab', email: 'bad@test.com', password: '123' },
    });
    assert.equal(res.status, 400);
  });
});
