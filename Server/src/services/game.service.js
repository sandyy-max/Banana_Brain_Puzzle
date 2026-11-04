// Game rules: Banana puzzle, scoring, optional computer opponent, daily coins.
const { fetchPuzzle } = require('./bananaApi.service');
const gameModel = require('../models/game.model');
const rewardModel = require('../models/reward.model');
const { resolveDifficulty, getDifficultyConfig } = require('../utils/difficulty');
const { botScores } = require('../utils/bot');

function createGameService(env) {
  function ensureRun(session) {
    if (!session.gameRun) {
      session.gameRun = {
        gameId: null,
        difficulty: 'medium',
        vsComputer: false,
        score: 0,
        played: 0,
        correct: 0,
        botCorrect: 0,
      };
    }
    return session.gameRun;
  }

  function publicStats(run) {
    return {
      score: run.score || 0,
      played: run.played || 0,
      correct: run.correct || 0,
      botCorrect: run.botCorrect || 0,
      difficulty: run.difficulty || 'medium',
      vsComputer: Boolean(run.vsComputer),
      gameId: run.gameId || null,
    };
  }

  async function beginGame(session, difficulty, vsComputer) {
    const level = resolveDifficulty(difficulty);
    const vs = Boolean(vsComputer);
    session.gameRun = {
      gameId: await gameModel.startGame({
        userId: session.userId,
        difficulty: level,
        vsComputer: vs,
      }),
      difficulty: level,
      vsComputer: vs,
      score: 0,
      played: 0,
      correct: 0,
      botCorrect: 0,
    };
    session.currentPuzzle = null;
    return { ...session.gameRun, config: getDifficultyConfig(level) };
  }

  async function startRound(session) {
    const run = ensureRun(session);
    const config = getDifficultyConfig(run.difficulty);
    const puzzle = await fetchPuzzle(env.bananaApiUrl);

    session.currentPuzzle = {
      solution: puzzle.solution,
      issuedAt: Date.now(),
      timeLimitSec: config.timeLimitSec,
    };

    return {
      question: puzzle.question,
      issuedAt: session.currentPuzzle.issuedAt,
      timeLimitSec: config.timeLimitSec,
      difficulty: run.difficulty,
      vsComputer: run.vsComputer,
      stats: publicStats(run),
    };
  }

  async function submitAnswer(session, rawAnswer, timedOut = false) {
    if (!session.currentPuzzle) {
      const error = new Error('No active puzzle. Start a new round first.');
      error.status = 400;
      throw error;
    }

    const run = ensureRun(session);
    const config = getDifficultyConfig(run.difficulty);
    const elapsedMs = Date.now() - session.currentPuzzle.issuedAt;
    const overTime = timedOut || elapsedMs > config.timeLimitSec * 1000 + 1500;

    let answer = null;
    if (!overTime) {
      answer = Number(rawAnswer);
      if (!Number.isInteger(answer)) {
        const error = new Error('Answer must be a whole number.');
        error.status = 400;
        throw error;
      }
    }

    const solution = session.currentPuzzle.solution;
    const correct = !overTime && answer === solution;
    const points = correct ? config.points : 0;
    const botCorrect = run.vsComputer ? botScores(run.difficulty) : false;

    session.currentPuzzle = null;
    run.played += 1;
    if (correct) {
      run.correct += 1;
      run.score += points;
    }
    if (botCorrect) run.botCorrect += 1;

    if (run.gameId) {
      await gameModel.recordRound({
        gameId: run.gameId,
        wasCorrect: correct,
        botCorrect: run.vsComputer ? botCorrect : null,
        points,
        playerAnswer: overTime ? null : answer,
      });
    }

    return {
      correct,
      timedOut: overTime,
      solution,
      pointsAwarded: points,
      botCorrect: run.vsComputer ? botCorrect : null,
      stats: publicStats(run),
      difficulty: run.difficulty,
      config,
    };
  }

  async function endGame(session) {
    const run = ensureRun(session);
    if (run.gameId) await gameModel.finishGame(run.gameId);

    const daily = await rewardModel.tryClaimDaily(session.userId, run.score || 0);

    const summary = {
      ...publicStats(run),
      difficulty: run.difficulty,
      gameId: run.gameId,
      savedToLeaderboard: Boolean(session.userId && run.gameId),
      dailyReward: daily,
    };

    session.currentPuzzle = null;
    session.gameRun = null;
    return summary;
  }

  async function getDaily(userId) {
    const challenge = rewardModel.getDailyChallenge();
    const claimed = userId ? await rewardModel.hasClaimedToday(userId) : false;
    return { ...challenge, claimed };
  }

  return {
    beginGame,
    startRound,
    submitAnswer,
    endGame,
    getStats: (session) => publicStats(ensureRun(session)),
    getLeaderboard: (limit) => gameModel.getLeaderboard(limit),
    getHistory: (userId, limit) => gameModel.getHistoryForUser(userId, limit),
    getDaily,
  };
}

module.exports = { createGameService };
