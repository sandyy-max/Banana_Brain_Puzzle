const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startBananaMock, bootApp, closeAll, client } = require('./helpers');

describe('health endpoint', () => {
  let mock;
  let app;
  let api;

  before(async () => {
    mock = await startBananaMock();
    app = await bootApp(mock.url);
    api = client(app.base);
  });

  after(() => closeAll(app, mock));

  it('returns ok', async () => {
    const res = await api.request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.ok, true);
  });

  it('blocks the game without login', async () => {
    const res = await api.request('/api/game/puzzle');
    assert.equal(res.status, 401);
  });
});
