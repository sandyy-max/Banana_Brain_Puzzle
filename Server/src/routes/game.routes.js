// All game routes need a logged-in player.
const express = require('express');
const { requireAuth } = require('../middleware/auth');

function createGameRoutes(gameController) {
  const router = express.Router();
  router.use(requireAuth);

  router.post('/begin', gameController.begin);
  router.get('/puzzle', gameController.newPuzzle);
  router.post('/answer', gameController.submit);
  router.post('/end', gameController.end);
  router.get('/stats', gameController.stats);
  router.get('/leaderboard', gameController.leaderboard);
  router.get('/history', gameController.history);
  router.get('/daily', gameController.daily);

  return router;
}

module.exports = { createGameRoutes };
