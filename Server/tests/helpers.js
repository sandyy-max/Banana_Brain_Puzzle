// Test helpers: fake Banana API, PGlite, cookie client.
const http = require('http');

function cookieFrom(res) {
  const header = res.headers.get('set-cookie');
  if (!header) return '';
  return header.split(';')[0];
}

function startBananaMock(solution = 7) {
  const mock = http.createServer((req, res) => {
    if (req.url.includes('fail=1')) {
      res.statusCode = 502;
      res.end('bad gateway');
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ question: 'https://example.com/puzzle.png', solution }));
  });
  return new Promise((resolve) => {
    mock.listen(0, '127.0.0.1', () => {
      resolve({ mock, url: `http://127.0.0.1:${mock.address().port}/api.php` });
    });
  });
}

async function bootApp(bananaApiUrl) {
  process.env.PORT = '3000';
  process.env.NODE_ENV = 'test';
  process.env.SESSION_SECRET = 'test-secret-value';
  process.env.BANANA_API_URL = bananaApiUrl;
  delete process.env.DATABASE_URL;

  const { loadEnvironment } = require('../src/config/environment');
  const { initDatabase, closeDatabase } = require('../src/config/database');
  const { createApp } = require('../src/app');

  const env = loadEnvironment();
  await initDatabase(env);
  const app = createApp(env);
  const server = app.listen(0);
  await new Promise((resolve) => server.on('listening', resolve));
  return {
    env,
    server,
    base: `http://127.0.0.1:${server.address().port}`,
    closeDatabase,
  };
}

async function closeAll(app, mock) {
  await new Promise((resolve) => app.server.close(resolve));
  await new Promise((resolve) => mock.mock.close(resolve));
  await app.closeDatabase();
}

function client(base) {
  let cookie = '';
  async function request(pathname, { method = 'GET', body } = {}) {
    const res = await fetch(`${base}${pathname}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const next = cookieFrom(res);
    if (next) cookie = next;
    const data = await res.json().catch(() => null);
    return { status: res.status, data };
  }
  return {
    request,
    resetCookie() {
      cookie = '';
    },
  };
}

async function register(api, name) {
  return api.request('/api/auth/register', {
    method: 'POST',
    body: { username: name, email: `${name}@test.com`, password: 'secret1' },
  });
}

module.exports = { startBananaMock, bootApp, closeAll, client, register };
