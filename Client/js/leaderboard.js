import { gameApi, authApi } from './api.js';
import { renderNav } from './auth.js';

export async function loadLeaderboard() {
  const user = await renderNav({ requireAuth: true });
  if (!user) return;
  const body = document.querySelector('#board-body');
  if (!body) return;
  try {
    const data = await gameApi.leaderboard();
    if (!data.entries.length) {
      body.innerHTML = `<tr><td colspan="5" class="empty">No finished games yet.</td></tr>`;
      return;
    }
    body.innerHTML = data.entries
      .map(
        (row, i) => `<tr>
        <td>${i + 1}</td><td>${row.username}</td><td>${row.score}</td>
        <td><span class="badge">${row.difficulty}</span></td>
        <td>${row.roundsCorrect}/${row.roundsPlayed}</td>
      </tr>`
      )
      .join('');
  } catch (error) {
    body.innerHTML = `<tr><td colspan="5" class="empty">${error.message}</td></tr>`;
  }
}

export async function loadProfile() {
  const user = await renderNav({ requireAuth: true });
  if (!user) return;
  const statsHost = document.querySelector('#profile-stats');
  const historyHost = document.querySelector('#history');
  const dailyHost = document.querySelector('#daily-box');
  try {
    const profile = await authApi.profile();
    const p = profile.profile;
    const s = p.stats;
    document.querySelector('#profile-name').textContent = p.username;
    document.querySelector('#profile-email').textContent = p.email;
    statsHost.innerHTML = `
      <div class="stat-pill"><span>Coins</span><strong>${p.coins}</strong></div>
      <div class="stat-pill"><span>Games</span><strong>${s.gamesPlayed}</strong></div>
      <div class="stat-pill"><span>Best</span><strong>${s.bestScore}</strong></div>
      <div class="stat-pill"><span>Win rate</span><strong>${s.winRate}%</strong></div>
      <div class="stat-pill"><span>Correct</span><strong>${s.totalCorrect}</strong></div>`;
    dailyHost.innerHTML = `<strong>Daily challenge</strong><p class="hint">${p.daily.title} · ${p.daily.coins} coins · ${p.daily.claimed ? 'Claimed today' : 'Still open'}</p>`;

    const history = await gameApi.history();
    if (!history.entries.length) {
      historyHost.innerHTML = `<p class="empty">Finish a game to see history here.</p>`;
      return;
    }
    historyHost.innerHTML = `<table class="board"><thead><tr><th>Score</th><th>Level</th><th>Correct</th><th>When</th></tr></thead><tbody>${history.entries
      .map(
        (row) => `<tr><td>${row.score}</td><td><span class="badge">${row.difficulty}</span></td>
        <td>${row.roundsCorrect}/${row.roundsPlayed}</td><td>${row.finishedAt || ''}</td></tr>`
      )
      .join('')}</tbody></table>`;
  } catch (error) {
    historyHost.textContent = error.message;
  }
}
