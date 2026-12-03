/**
 * PostgreSQL access.
 * DATABASE_URL → real Postgres (`pg` Pool)
 * otherwise    → PGlite (Postgres in-process, no install)
 */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

let pool = null;
let pglite = null;

async function query(text, params = []) {
  if (pool) return pool.query(text, params);
  if (!pglite) throw new Error('Database has not been initialised');
  const result = await pglite.query(text, params);
  return {
    rows: result.rows || [],
    rowCount: result.affectedRows ?? result.rows?.length ?? 0,
  };
}

async function withTransaction(work) {
  if (pool) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  if (!pglite) throw new Error('Database has not been initialised');
  return pglite.transaction(async (tx) => work(tx));
}

async function applySchema() {
  const sql = fs.readFileSync(path.join(__dirname, '../../sql/schema.sql'), 'utf8');
  if (pool) {
    await pool.query(sql);
    return;
  }
  await pglite.exec(sql);
}

async function initDatabase(env) {
  if (pglite || pool) return;

  if (env.databaseUrl) {
    pool = new Pool({ connectionString: env.databaseUrl, max: env.nodeEnv === 'test' ? 4 : 10 });
    await pool.query('SELECT 1');
    await applySchema();
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(16) NOT NULL DEFAULT 'player'`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended BOOLEAN NOT NULL DEFAULT FALSE`);
    await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ`);
    return;
  }

  const { PGlite } = require('@electric-sql/pglite');
  if (env.nodeEnv === 'test') {
    pglite = new PGlite();
  } else {
    const dataDir = path.resolve(__dirname, '../../data/pglite');
    fs.mkdirSync(dataDir, { recursive: true });
    pglite = new PGlite(dataDir);
  }
  if (pglite.waitReady) await pglite.waitReady;
  await applySchema();
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(16) NOT NULL DEFAULT 'player'`);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended BOOLEAN NOT NULL DEFAULT FALSE`);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ`);
}

function getPool() {
  return pool;
}

async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
  }
  if (pglite) {
    await pglite.close();
    pglite = null;
  }
}

module.exports = { initDatabase, query, withTransaction, getPool, closeDatabase };
