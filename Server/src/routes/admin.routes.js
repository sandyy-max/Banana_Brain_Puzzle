// Admin-only routes. Authentication is not enough — role must be admin.
const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth, requireAdmin } = require('../middleware/auth');

function createAdminRoutes() {
  const router = express.Router();
  router.use(requireAuth, requireAdmin);
  router.get('/users', authController.adminUsers);
  router.get('/stats', authController.adminStats);
  router.patch('/users/:id/status', authController.adminSetStatus);
  router.delete('/users/:id', authController.adminDeleteUser);
  return router;
}

module.exports = { createAdminRoutes };
