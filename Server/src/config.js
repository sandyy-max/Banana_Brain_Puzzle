'use strict';

require('dotenv').config();

const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  sessionSecret: process.env.SESSION_SECRET || 'dev-only-insecure-secret-change-me',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:3000',
};

if (config.nodeEnv === 'production' && config.sessionSecret.startsWith('dev-only')) {
  throw new Error('SESSION_SECRET must be set in production');
}

module.exports = config;
