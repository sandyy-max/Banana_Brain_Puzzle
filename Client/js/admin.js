import { authApi } from './api.js';
import { renderNav } from './auth.js';

function when(value) {
  if (!value) return 'Never';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Never';
  return d.toLocaleString();
}

function barRows(items, labelKey, valueKey) {
  const max = Math.max(1, ...items.map((row) => Number(row[valueKey]) || 0));
  if (!items.length) return '<p class="hint">No data yet.</p>';
  return items
    .map((row) => {
      const value = Number(row[valueKey]) || 0;
      const width = Math.round((value / max) * 100);
      return `<div class="bar-row">
        <span>${row[labelKey]}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div>
        <strong>${value}</strong>
      </div>`;
    })
    .join('');
}

function paintKpi(stats) {
  const wrong = Math.max(0, (stats.roundsPlayed || 0) - (stats.roundsCorrect || 0));
  const cards = [
    ['Active players', stats.activePlayers],
    ['Logged in today', stats.loggedInToday],
    ['Suspended', stats.suspendedPlayers],
    ['Games finished', stats.gamesFinished],
    ['Average score', stats.avgScore],
    ['Coins held', stats.coinsHeld],
  ];
  document.querySelector('#kpi-row').innerHTML = cards
    .map(([label, value]) => `<div class="stat-pill"><span>${label}</span><strong>${value ?? 0}</strong></div>`)
    .join('');
  document.querySelector('#chart-difficulty').innerHTML = barRows(
    stats.byDifficulty || [],
    'difficulty',
    'count'
  );
  document.querySelector('#chart-week').innerHTML = barRows(stats.gamesLast7Days || [], 'day', 'count');
  document.querySelector('#chart-accuracy').innerHTML = barRows(
    [
      { label: 'Correct', count: stats.roundsCorrect || 0 },
      { label: 'Wrong', count: wrong },
    ],
    'label',
    'count'
  );
}

function paintActive(list) {
  const body = document.querySelector('#active-body');
  if (!list.length) {
    body.innerHTML = '<tr><td colspan="4" class="empty">No active players yet.</td></tr>';
    return;
  }
  body.innerHTML = list
    .map(
      (row) => `<tr>
        <td>${row.username}</td>
        <td>${row.email}</td>
        <td>${row.coins}</td>
        <td>${when(row.lastLoginAt)}</td>
      </tr>`
    )
    .join('');
}

function paintPlayers(users) {
  const body = document.querySelector('#admin-body');
  const players = users.filter((row) => row.role === 'player');
  if (!players.length) {
    body.innerHTML = '<tr><td colspan="7" class="empty">No players yet.</td></tr>';
    return;
  }
  body.innerHTML = players
    .map((row) => {
      const status = row.suspended ? 'suspended' : 'active';
      const toggleLabel = row.suspended ? 'Restore' : 'Suspend';
      return `<tr>
        <td>${row.id}</td>
        <td>${row.username}</td>
        <td><span class="badge">${row.role}</span></td>
        <td><span class="badge badge-${status}">${status}</span></td>
        <td>${row.coins}</td>
        <td>${row.gamesPlayed}</td>
        <td class="row-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-suspend="${row.id}" data-next="${row.suspended ? '0' : '1'}">${toggleLabel}</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete="${row.id}">Delete</button>
        </td>
      </tr>`;
    })
    .join('');
}

function flash(message, ok) {
  const el = document.querySelector('#admin-feedback');
  el.className = `feedback show ${ok ? 'success' : 'error'}`;
  el.textContent = message;
}

export async function loadAdmin() {
  const user = await renderNav({ requireAuth: true });
  if (!user) return;
  if (user.role !== 'admin') {
    location.href = '/index.html';
    return;
  }

  async function refresh() {
    const [statsRes, usersRes] = await Promise.all([authApi.adminStats(), authApi.adminUsers()]);
    paintKpi(statsRes.stats);
    paintActive(statsRes.stats.activePlayersList || []);
    paintPlayers(usersRes.users || []);
  }

  document.querySelector('#admin-body').addEventListener('click', async (event) => {
    const suspendBtn = event.target.closest('[data-suspend]');
    const deleteBtn = event.target.closest('[data-delete]');
    try {
      if (suspendBtn) {
        const id = Number(suspendBtn.dataset.suspend);
        const suspended = suspendBtn.dataset.next === '1';
        await authApi.adminSetStatus(id, suspended);
        flash(suspended ? 'Player suspended.' : 'Player restored.', true);
        await refresh();
      }
      if (deleteBtn) {
        if (!confirm('Delete this player and their games?')) return;
        await authApi.adminDeleteUser(Number(deleteBtn.dataset.delete));
        flash('Player deleted.', true);
        await refresh();
      }
    } catch (error) {
      flash(error.message, false);
    }
  });

  try {
    await refresh();
  } catch (error) {
    flash(error.message, false);
  }
}
