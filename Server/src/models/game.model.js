// Games and rounds. Score updates run in a transaction.
const { query, withTransaction } = require('../config/database');

async function startGame({ userId, difficulty, vsComputer }) {
  const result = await query(
    `INSERT INTO games (user_id, difficulty, vs_computer)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [userId, difficulty, Boolean(vsComputer)]
  );
  return result.rows[0].id;
}

async function recordRound({ gameId, wasCorrect, botCorrect, points, playerAnswer }) {
  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO game_rounds (game_id, was_correct, bot_correct, points, player_answer)
       VALUES ($1, $2, $3, $4, $5)`,
      [gameId, wasCorrect, botCorrect, points, playerAnswer]
    );
    await client.query(
      `UPDATE games
       SET score = score + $1,
           rounds_played = rounds_played + 1,
           rounds_correct = rounds_correct + $2,
           bot_correct = bot_correct + $3
       WHERE id = $4`,
      [points, wasCorrect ? 1 : 0, botCorrect ? 1 : 0, gameId]
    );
  });
}

async function finishGame(gameId) {
  await query(`UPDATE games SET finished_at = NOW() WHERE id = $1`, [gameId]);
}

async function getLeaderboard(limit = 10) {
  const result = await query(
    `SELECT g.score, g.difficulty, g.rounds_correct AS "roundsCorrect",
            g.rounds_played AS "roundsPlayed", g.finished_at AS "finishedAt",
            g.vs_computer AS "vsComputer", u.username
     FROM games g
     INNER JOIN users u ON u.id = g.user_id
     WHERE g.finished_at IS NOT NULL
     ORDER BY g.score DESC, g.finished_at ASC
     LIMIT $1`,
    [limit]
  );
  return result.rows;
}

async function getHistoryForUser(userId, limit = 20) {
  const result = await query(
    `SELECT id, difficulty, score, rounds_played AS "roundsPlayed",
            rounds_correct AS "roundsCorrect", vs_computer AS "vsComputer",
            started_at AS "startedAt", finished_at AS "finishedAt"
     FROM games
     WHERE user_id = $1 AND finished_at IS NOT NULL
     ORDER BY finished_at DESC
     LIMIT $2`,
    [userId, limit]
  );
  return result.rows;
}

module.exports = {
  startGame,
  recordRound,
  finishGame,
  getLeaderboard,
  getHistoryForUser,
};
