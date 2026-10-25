'use strict';

const app = require('./app');
const config = require('./config');
const { dbPath } = require('./db/connection');

app.listen(config.port, () => {
  console.log(`PocketFlow listening on http://localhost:${config.port}`);
  console.log(`SQLite database: ${dbPath}`);
});
