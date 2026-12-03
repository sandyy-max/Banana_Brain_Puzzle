// Load env, open PostgreSQL, then listen.
const { loadEnvironment } = require('./src/config/environment');
const { initDatabase } = require('./src/config/database');
const { createApp } = require('./src/app');
const { migrateSqliteIfPresent } = require('./scripts/migrate-sqlite');
const { ensureAdminUser } = require('./src/services/auth.service');

async function start() {
  const env = loadEnvironment();
  await initDatabase(env);
  await migrateSqliteIfPresent(env);
  await ensureAdminUser(env.adminPassword);

  const app = createApp(env);
  app.listen(env.port, () => {
    console.log(`Banana Brain running at http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
