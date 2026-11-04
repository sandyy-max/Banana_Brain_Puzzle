// Simple computer opponent — no sockets. Chance depends on difficulty.
const BOT_HIT = { easy: 0.35, medium: 0.5, hard: 0.65 };

function botScores(difficulty) {
  const chance = BOT_HIT[difficulty] || BOT_HIT.medium;
  return Math.random() < chance;
}

module.exports = { botScores };
