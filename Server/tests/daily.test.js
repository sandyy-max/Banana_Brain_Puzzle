const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startBananaMock, bootApp, closeAll, client, register } = require('./helpers');

describe('daily challenge coins', () => {
  let mock;
  let app;
  let api;

  before(async () => {
    mock = await startBananaMock(7);
    app = await bootApp(mock.url);
    api = client(app.base);
    await register(api, `coin${Date.now()}`);
  });

  after(() => closeAll(app, mock));

  it('awards coins once when score reaches 20', async () => {
    await api.request('/api/game/begin', { method: 'POST', body: { difficulty: 'easy' } });
    for (let i = 0; i < 4; i += 1) {
      await api.request('/api/game/puzzle');
      await api.request('/api/game/answer', { method: 'POST', body: { answer: 7 } });
    }
    const ended = await api.request('/api/game/end', { method: 'POST', body: {} });
    assert.equal(ended.status, 200);
    assert.equal(ended.data.summary.score, 20);
    assert.equal(
      ended.data.summary.dailyReward.awarded,
      true,
      JSON.stringify(ended.data.summary.dailyReward)
    );
    assert.equal(ended.data.summary.dailyReward.coins, 15);

    const profile = await api.request('/api/auth/profile');
    assert.equal(profile.data.profile.coins, 15);
    assert.equal(profile.data.profile.daily.claimed, true);

    await api.request('/api/game/begin', { method: 'POST', body: { difficulty: 'easy' } });
    for (let i = 0; i < 4; i += 1) {
      await api.request('/api/game/puzzle');
      await api.request('/api/game/answer', { method: 'POST', body: { answer: 7 } });
    }
    const second = await api.request('/api/game/end', { method: 'POST', body: {} });
    assert.equal(second.data.summary.dailyReward.awarded, false);
    const again = await api.request('/api/auth/profile');
    assert.equal(again.data.profile.coins, 15);
  });
});
