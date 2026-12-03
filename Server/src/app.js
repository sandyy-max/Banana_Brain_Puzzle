// Wires middleware, static Client files, and /api routes.
const path = require('path');
const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const helmet = require('helmet');
const cors = require('cors');
const { createGameService } = require('./services/game.service');
const { createGameController } = require('./controllers/game.controller');
const { createGameRoutes } = require('./routes/game.routes');
const { createAuthRoutes } = require('./routes/auth.routes');
const { createAdminRoutes } = require('./routes/admin.routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { getPool } = require('./config/database');

function createApp(env) {
  const app = express();
  const gameController = createGameController(createGameService(env));

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '32kb' }));
  app.use(express.urlencoded({ extended: false }));

  const sessionConfig = {
    name: 'banana.sid',
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.nodeEnv === 'production',
      maxAge: 1000 * 60 * 60 * 8,
    },
  };

  // connect-pg-simple needs a real pg Pool. PGlite uses the default memory store.
  const pgPool = getPool();
  if (env.nodeEnv !== 'test' && pgPool) {
    sessionConfig.store = new pgSession({
      pool: pgPool,
      tableName: 'session',
      createTableIfMissing: false,
    });
  }

  app.use(session(sessionConfig));

  const clientPath = path.resolve(__dirname, '../../Client');
  app.use(express.static(clientPath));

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, service: 'banana-brain' });
  });

  app.use('/api/auth', createAuthRoutes());
  app.use('/api/admin', createAdminRoutes());
  app.use('/api/game', createGameRoutes(gameController));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(clientPath, 'index.html'));
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
