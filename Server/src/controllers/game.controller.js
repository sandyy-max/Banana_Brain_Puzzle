// Thin HTTP layer around game.service.
function createGameController(gameService) {
  async function begin(req, res, next) {
    try {
      const game = await gameService.beginGame(
        req.session,
        req.body?.difficulty,
        req.body?.vsComputer
      );
      res.json({ ok: true, game });
    } catch (error) {
      next(error);
    }
  }

  async function newPuzzle(req, res, next) {
    try {
      if (!req.session.gameRun?.gameId) {
        await gameService.beginGame(
          req.session,
          req.session.gameRun?.difficulty || 'medium',
          req.session.gameRun?.vsComputer
        );
      }
      const puzzle = await gameService.startRound(req.session);
      res.json({ ok: true, ...puzzle });
    } catch (error) {
      next(error);
    }
  }

  async function submit(req, res, next) {
    try {
      const result = await gameService.submitAnswer(
        req.session,
        req.body?.answer,
        Boolean(req.body?.timedOut)
      );
      res.json({ ok: true, ...result });
    } catch (error) {
      next(error);
    }
  }

  async function end(req, res, next) {
    try {
      res.json({ ok: true, summary: await gameService.endGame(req.session) });
    } catch (error) {
      next(error);
    }
  }

  function stats(req, res) {
    res.json({ ok: true, stats: gameService.getStats(req.session) });
  }

  async function leaderboard(req, res, next) {
    try {
      const limit = Math.min(Number(req.query.limit) || 10, 50);
      res.json({ ok: true, entries: await gameService.getLeaderboard(limit) });
    } catch (error) {
      next(error);
    }
  }

  async function history(req, res, next) {
    try {
      const limit = Math.min(Number(req.query.limit) || 20, 50);
      res.json({ ok: true, entries: await gameService.getHistory(req.session.userId, limit) });
    } catch (error) {
      next(error);
    }
  }

  async function daily(req, res, next) {
    try {
      res.json({ ok: true, daily: await gameService.getDaily(req.session.userId) });
    } catch (error) {
      next(error);
    }
  }

  return { begin, newPuzzle, submit, end, stats, leaderboard, history, daily };
}

module.exports = { createGameController };
