'use strict';

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, '..', '..', 'data');
const dbPath = path.join(dataDir, 'pocketflow.db');
const schemaPath = path.join(__dirname, 'schema.sql');

let db;

// One shared connection for the process. Creates the file + tables if needed.
function getDb() {
  if (db) return db;

  fs.mkdirSync(dataDir, { recursive: true });

  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  // SQLite turns FK checks off by default — turn them on every time.
  db.pragma('foreign_keys = ON');

  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);

  return db;
}

module.exports = { getDb, dbPath };
