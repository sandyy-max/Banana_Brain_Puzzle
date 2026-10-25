'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const { registerUser, authenticateUser, findUserById } = require('../services/authService');
const { requireAuth } = require('../middleware/auth');
const { isPlainObject } = require('../validators/common');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Try again later.' },
});

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const user = await registerUser(req.body.email, req.body.password);

    // New session id after signup (helps stop session fixation attacks).
    await new Promise((resolve, reject) => {
      req.session.regenerate((err) => (err ? reject(err) : resolve()));
    });
    req.session.userId = user.id;
    req.session.csrfToken = require('crypto').randomBytes(32).toString('hex');

    res.status(201).json({
      user: { id: user.id, email: user.email },
      csrfToken: req.session.csrfToken,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const user = await authenticateUser(req.body.email, req.body.password);

    // Same as register: rotate the session when the user becomes logged in.
    await new Promise((resolve, reject) => {
      req.session.regenerate((err) => (err ? reject(err) : resolve()));
    });
    req.session.userId = user.id;
    req.session.csrfToken = require('crypto').randomBytes(32).toString('hex');

    res.json({
      user: { id: user.id, email: user.email },
      csrfToken: req.session.csrfToken,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', requireAuth, (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
    res.json({ ok: true });
  });
});

router.get('/me', requireAuth, (req, res, next) => {
  try {
    const user = findUserById(req.session.userId);
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    res.json({ user: { id: user.id, email: user.email } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
