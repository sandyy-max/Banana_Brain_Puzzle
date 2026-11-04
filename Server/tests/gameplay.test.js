const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startBananaMock, bootApp, closeAll, client, register } = require('./helpers');

describe('gameplay and access control', () => {
  let mock;
  let app;
  let api;

  before(async () => {
    mock = await startBananaMock(7);
    app = await bootApp(mock.url);
    api = client(app.base);
    await register(api, `ann${Date.now()}`);
  });

  after(() => closeAll(app, mock));

  it('puzzle JSON does not include the solution', async () => {
    await api.request('/api/game/begin', { method: 'POST', body: { difficulty: 'easy' } });
    const puzzle = await api.request('/api/game/puzzle');
    assert.equal(puzzle.status, 200);
    assert.equal(puzzle.data.solution, undefined);
    assert.equal(puzzle.data.timeLimitSec, 45);
  });

  it('awards easy points for a correct answer', async () => {
    const result = await api.request('/api/game/answer', { method: 'POST', body: { answer: 7 } });
    assert.equal(result.data.correct, true);
    assert.equal(result.data.pointsAwarded, 5);
  });

  it('rejects a non-integer answer', async () => {
    await api.request('/api/game/puzzle');
    const result = await api.request('/api/game/answer', { method: 'POST', body: { answer: 'seven' } });
    assert.equal(result.status, 400);
  });

  it('marks a timeout as incorrect', async () => {
    await api.request('/api/game/puzzle');
    const result = await api.request('/api/game/answer', {
      method: 'POST',
      body: { answer: 7, timedOut: true },
    });
    assert.equal(result.data.correct, false);
    assert.equal(result.data.pointsAwarded, 0);
  });

  it('keeps history private to the owner', async () => {
    await api.request('/api/game/end', { method: 'POST', body: {} });
    const mine = await api.request('/api/game/history');
    assert.ok(mine.data.entries.length >= 1);

    const other = client(app.base);
    await register(other, `bob${Date.now()}`);
    const theirs = await other.request('/api/game/history');
    assert.equal(theirs.data.entries.length, 0);
  });

  it('login fails with a wrong password', async () => {
    const name = `pw${Date.now()}`;
    const player = client(app.base);
    await register(player, name);
    player.resetCookie();
    const bad = await player.request('/api/auth/login', {
      method: 'POST',
      body: { username: name, password: 'nope-no' },
    });
    assert.equal(bad.status, 401);
  });
});
