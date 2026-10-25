'use strict';

const path = require('path');
const express = require('express');

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '16kb' }));

// Temporary health check — real API routes land on Day 2–3
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'PocketFlow', day: 1 });
});

const clientDir = path.join(__dirname, '..', '..', 'Client');
app.use(express.static(clientDir));

app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;
