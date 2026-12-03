// User queries — PostgreSQL, $1 placeholders.
const { query } = require('../config/database');

const USER_COLS = `id, username, email, coins, role, suspended,
  last_login_at AS "lastLoginAt", created_at AS "createdAt"`;

async function createUser({ username, email, passwordHash, role = 'player' }) {
  const result = await query(
    `INSERT INTO users (username, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${USER_COLS}`,
    [username, email, passwordHash, role === 'admin' ? 'admin' : 'player']
  );
  return result.rows[0];
}

async function findById(id) {
  const result = await query(`SELECT ${USER_COLS} FROM users WHERE id = $1`, [id]);
  return result.rows[0] || null;
}

async function findByUsername(username) {
  const result = await query(
    `SELECT ${USER_COLS}, password_hash AS "passwordHash"
     FROM users WHERE LOWER(username) = LOWER($1)`,
    [username]
  );
  return result.rows[0] || null;
}

async function findByEmail(email) {
  const result = await query(
    `SELECT ${USER_COLS}, password_hash AS "passwordHash"
     FROM users WHERE LOWER(email) = LOWER($1)`,
    [email]
  );
  return result.rows[0] || null;
}

async function touchLogin(userId) {
  await query(`UPDATE users SET last_login_at = NOW() WHERE id = $1`, [userId]);
}

async function getProfileStats(userId) {
  const result = await query(
    `SELECT
       COUNT(*)::int AS "gamesPlayed",
       COALESCE(SUM(score), 0)::int AS "totalScore",
       COALESCE(MAX(score), 0)::int AS "bestScore",
       COALESCE(SUM(rounds_correct), 0)::int AS "totalCorrect",
       COALESCE(SUM(rounds_played), 0)::int AS "totalRounds"
     FROM games
     WHERE user_id = $1 AND finished_at IS NOT NULL`,
    [userId]
  );
  return result.rows[0];
}

async function listUsers() {
  const result = await query(
    `SELECT u.id, u.username, u.email, u.coins, u.role, u.suspended,
            u.last_login_at AS "lastLoginAt",
            u.created_at AS "createdAt",
            COUNT(g.id)::int AS "gamesPlayed"
     FROM users u
     LEFT JOIN games g ON g.user_id = u.id AND g.finished_at IS NOT NULL
     GROUP BY u.id
     ORDER BY u.id`
  );
  return result.rows;
}

async function setRole(userId, role) {
  await query(`UPDATE users SET role = $1 WHERE id = $2`, [role, userId]);
}

async function setSuspended(userId, suspended) {
  const result = await query(
    `UPDATE users SET suspended = $1
     WHERE id = $2 AND role = 'player'
     RETURNING ${USER_COLS}`,
    [Boolean(suspended), userId]
  );
  return result.rows[0] || null;
}

async function deletePlayer(userId) {
  await query(`DELETE FROM daily_claims WHERE user_id = $1`, [userId]);
  await query(`DELETE FROM games WHERE user_id = $1`, [userId]);
  const result = await query(
    `DELETE FROM users WHERE id = $1 AND role = 'player' RETURNING id`,
    [userId]
  );
  return Boolean(result.rows[0]);
}

async function getAdminStats() {
  const users = await query(
    `SELECT
       COUNT(*) FILTER (WHERE role = 'player')::int AS "players",
       COUNT(*) FILTER (WHERE role = 'player' AND suspended = FALSE)::int AS "activePlayers",
       COUNT(*) FILTER (WHERE role = 'player' AND suspended = TRUE)::int AS "suspendedPlayers",
       COUNT(*) FILTER (
         WHERE role = 'player' AND last_login_at >= NOW() - INTERVAL '1 day'
       )::int AS "loggedInToday"
     FROM users`
  );
  const games = await query(
    `SELECT
       COUNT(*)::int AS "gamesFinished",
       COALESCE(SUM(score), 0)::int AS "totalScore",
       COALESCE(ROUND(AVG(score)), 0)::int AS "avgScore",
       COALESCE(SUM(rounds_played), 0)::int AS "roundsPlayed",
       COALESCE(SUM(rounds_correct), 0)::int AS "roundsCorrect"
     FROM games
     WHERE finished_at IS NOT NULL`
  );
  const difficulty = await query(
    `SELECT difficulty, COUNT(*)::int AS count
     FROM games
     WHERE finished_at IS NOT NULL
     GROUP BY difficulty
     ORDER BY difficulty`
  );
  const daily = await query(
    `SELECT to_char(finished_at, 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
     FROM games
     WHERE finished_at IS NOT NULL
     GROUP BY day
     ORDER BY day DESC
     LIMIT 7`
  );
  const coins = await query(`SELECT COALESCE(SUM(coins), 0)::int AS "coinsHeld" FROM users`);
  const active = await query(
    `SELECT id, username, email, coins, last_login_at AS "lastLoginAt"
     FROM users
     WHERE role = 'player' AND suspended = FALSE
     ORDER BY last_login_at DESC NULLS LAST, id DESC
     LIMIT 12`
  );
  return {
    ...users.rows[0],
    ...games.rows[0],
    coinsHeld: coins.rows[0].coinsHeld,
    byDifficulty: difficulty.rows,
    gamesLast7Days: daily.rows,
    activePlayersList: active.rows,
  };
}

async function getCoins(userId) {
  const result = await query(`SELECT coins FROM users WHERE id = $1`, [userId]);
  return result.rows[0] ? result.rows[0].coins : 0;
}

module.exports = {
  createUser,
  findById,
  findByUsername,
  findByEmail,
  touchLogin,
  getProfileStats,
  listUsers,
  setRole,
  setSuspended,
  deletePlayer,
  getAdminStats,
  getCoins,
};
