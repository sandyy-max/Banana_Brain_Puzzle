// Daily coins are decided here — the browser cannot send a coin amount.
const { query, withTransaction } = require('../config/database');

const DAILY_MIN_SCORE = 20;
const DAILY_COINS = 15;

function getDailyChallenge() {
  return {
    date: new Date().toISOString().slice(0, 10),
    title: 'Finish a game with 20 or more points',
    minScore: DAILY_MIN_SCORE,
    coins: DAILY_COINS,
  };
}

async function hasClaimedToday(userId) {
  const result = await query(
    `SELECT 1 FROM daily_claims WHERE user_id = $1 AND claim_date = CURRENT_DATE`,
    [userId]
  );
  return (result.rowCount || result.rows.length) > 0;
}

async function tryClaimDaily(userId, score) {
  const challenge = getDailyChallenge();
  if (!userId || Number(score) < challenge.minScore) {
    return { awarded: false, coins: 0, reason: 'not_eligible' };
  }
  if (await hasClaimedToday(userId)) {
    return { awarded: false, coins: 0, reason: 'already_claimed' };
  }

  try {
    await query(
      `INSERT INTO daily_claims (user_id, claim_date, coins_awarded)
       VALUES ($1, CURRENT_DATE, $2)`,
      [userId, challenge.coins]
    );
    const updated = await query(
      `UPDATE users SET coins = coins + $1 WHERE id = $2 RETURNING coins`,
      [challenge.coins, userId]
    );
    return {
      awarded: true,
      coins: challenge.coins,
      balance: updated.rows[0]?.coins ?? challenge.coins,
    };
  } catch (error) {
    if (error.code === '23505' || /unique|duplicate/i.test(String(error.message))) {
      return { awarded: false, coins: 0, reason: 'already_claimed' };
    }
    throw error;
  }
}

module.exports = {
  getDailyChallenge,
  hasClaimedToday,
  tryClaimDaily,
  DAILY_MIN_SCORE,
  DAILY_COINS,
  withTransaction,
};
