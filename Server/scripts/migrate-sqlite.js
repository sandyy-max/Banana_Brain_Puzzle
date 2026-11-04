// One-way copy from the old SQLite file into PostgreSQL. SQLite is not deleted.
const fs = require('fs');
const { query } = require('../src/config/database');

async function migrateSqliteIfPresent(env) {
  const sqlitePath = env.sqlitePath;
  if (!sqlitePath || !fs.existsSync(sqlitePath)) return;

  let Database;
  try {
    Database = require('better-sqlite3');
  } catch {
    console.log('SQLite driver missing; skip data copy.');
    return;
  }

  const existing = await query('SELECT COUNT(*)::int AS n FROM users');
  if (existing.rows[0].n > 0) {
    console.log('PostgreSQL already has users; skip SQLite copy.');
    return;
  }

  const sqlite = new Database(sqlitePath, { readonly: true });
  const users = sqlite.prepare('SELECT * FROM users').all();
  const idMap = new Map();

  for (const user of users) {
    const inserted = await query(
      `INSERT INTO users (username, email, password_hash, created_at)
       VALUES ($1, $2, $3, COALESCE($4::timestamptz, NOW()))
       RETURNING id`,
      [user.username, user.email, user.password_hash, user.created_at]
    );
    idMap.set(user.id, inserted.rows[0].id);
  }

  const games = sqlite.prepare('SELECT * FROM games').all();
  const gameMap = new Map();
  for (const game of games) {
    const inserted = await query(
      `INSERT INTO games (user_id, difficulty, score, rounds_played, rounds_correct, started_at, finished_at)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::timestamptz, NOW()), $7::timestamptz)
       RETURNING id`,
      [
        game.user_id ? idMap.get(game.user_id) || null : null,
        game.difficulty,
        game.score,
        game.rounds_played,
        game.rounds_correct,
        game.started_at,
        game.finished_at,
      ]
    );
    gameMap.set(game.id, inserted.rows[0].id);
  }

  const rounds = sqlite.prepare('SELECT * FROM game_rounds').all();
  for (const round of rounds) {
    const gameId = gameMap.get(round.game_id);
    if (!gameId) continue;
    await query(
      `INSERT INTO game_rounds (game_id, was_correct, points, player_answer, answered_at)
       VALUES ($1, $2, $3, $4, COALESCE($5::timestamptz, NOW()))`,
      [
        gameId,
        Boolean(round.was_correct),
        round.points,
        round.player_answer,
        round.answered_at,
      ]
    );
  }

  sqlite.close();
  console.log(`Copied ${users.length} users and ${games.length} games from SQLite.`);
}

module.exports = { migrateSqliteIfPresent };
