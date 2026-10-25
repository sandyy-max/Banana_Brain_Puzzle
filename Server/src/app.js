'use strict';

const path = require('path');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const config = require('./config');
const { getDb } = require('./db/connection');
const { ensureCsrfToken, requireCsrf } = require('./middleware/csrf');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const expenseRoutes = require('./routes/expenses');
const currencyRoutes = require('./routes/currency');

// Initialise DB schema on startup (does not wipe data)
getDb();

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        "default-src": ["'self'"],
        "script-src": ["'self'"],
        "style-src": ["'self'", 'https://fonts.googleapis.com'],
        "font-src": ["'self'", 'https://fonts.gstatic.com'],
        "img-src": ["'self'", 'data:'],
        "connect-src": ["'self'"],
        "object-src": ["'none'"],
        "base-uri": ["'self'"],
        "form-action": ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  })
);

app.use(express.json({ limit: '16kb' }));

app.use(
  session({
    name: 'connect.sid',
    secret: config.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production',
      maxAge: 1000 * 60 * 60 * 8, // 8 hours
    },
  })
);

app.use(ensureCsrfToken);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'PocketFlow', day: 3 });
});

app.get('/api/csrf-token', (req, res) => {
  res.json({ csrfToken: req.session.csrfToken });
});

app.use('/api/auth', requireCsrf, authRoutes);
app.use('/api/expenses', requireCsrf, expenseRoutes);
app.use('/api/currency', requireCsrf, currencyRoutes);

const clientDir = path.join(__dirname, '..', '..', 'Client');
app.use(express.static(clientDir));

app.use('/api', notFound);
app.use(errorHandler);

module.exports = app;
