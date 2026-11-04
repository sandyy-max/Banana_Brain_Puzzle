// User queries — PostgreSQL, $1 placeholders.
const { query } = require('../config/database');

async function createUser({ username, email, passwordHash }) {
  const result = await query(
    `INSERT INTO users (username, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING id, username, email, coins, created_at AS "createdAt"`,
    [username, email, passwordHash]
  );
  return result.rows[0];
}

async function findById(id) {
  const result = await query(
    `SELECT id, username, email, coins, created_at AS "createdAt"
     FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function findByUsername(username) {
  const result = await query(
    `SELECT id, username, email, coins, password_hash AS "passwordHash",
            created_at AS "createdAt"
     FROM users WHERE LOWER(username) = LOWER($1)`,
    [username]
  );
  return result.rows[0] || null;
}

async function findByEmail(email) {
  const result = await query(
    `SELECT id, username, email, coins, password_hash AS "passwordHash",
            created_at AS "createdAt"
     FROM users WHERE LOWER(email) = LOWER($1)`,
    [email]
  );
  return result.rows[0] || null;
}

async function getProfileStats(userId) {
  const result = await query(
    `SELECT
       COUNT(*)::int AS "gamesPlayed",
       COALESCE(SUM(score), 0)::int AS "totalScore",
       COALESCE(MAX(score), 0)::int AS "bestScore",
       COALESCE(SUM(rounds_correct), 0)::int AS "totalCorrect",
       COALESCE(SUM(rounds_played), 0)::int AS "totalRounds",
       COALESCE(SUM(bot_correct), 0)::int AS "botCorrect"
     FROM games
     WHERE user_id = $1 AND finished_at IS NOT NULL`,
    [userId]
  );
  return result.rows[0];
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
  getProfileStats,
  getCoins,
};
