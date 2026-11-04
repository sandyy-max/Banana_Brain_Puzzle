const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startBananaMock, bootApp, closeAll, client, register } = require('./helpers');

describe('Banana API failures and wrong answers', () => {
  let mock;
  let app;
  let api;

  before(async () => {
    mock = await startBananaMock(4);
    app = await bootApp(mock.url);
    api = client(app.base);
    await register(api, `fail${Date.now()}`);
  });

  after(() => closeAll(app, mock));

  it('scores 0 for an incorrect answer', async () => {
    await api.request('/api/game/begin', { method: 'POST', body: { difficulty: 'medium' } });
    await api.request('/api/game/puzzle');
    const result = await api.request('/api/game/answer', { method: 'POST', body: { answer: 999 } });
    assert.equal(result.data.correct, false);
    assert.equal(result.data.pointsAwarded, 0);
  });

  it('rejects a duplicate username', async () => {
    const name = `dup${Date.now()}`;
    const other = client(app.base);
    const first = await register(other, name);
    assert.equal(first.status, 201);
    const second = await register(client(app.base), name);
    assert.equal(second.status, 409);
  });

  it('rejects guest answer with 401', async () => {
    const guest = client(app.base);
    const result = await guest.request('/api/game/answer', { method: 'POST', body: { answer: 1 } });
    assert.equal(result.status, 401);
  });
});
