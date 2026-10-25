'use strict';

/**
 * Day 3 smoke tests against a running server (default http://localhost:3000).
 * Run: node tests/smoke-day3.js
 */

const BASE = process.env.SMOKE_BASE_URL || 'http://localhost:3000';

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

function parseSetCookie(res) {
  const raw = typeof res.headers.getSetCookie === 'function'
    ? res.headers.getSetCookie()
    : [];
  if (raw.length) return raw.map((c) => c.split(';')[0]).join('; ');
  const single = res.headers.get('set-cookie');
  return single ? single.split(',').map((p) => p.split(';')[0].trim()).join('; ') : '';
}

async function request(jar, method, path, { body, csrf } = {}) {
  const headers = { Accept: 'application/json' };
  if (jar.cookie) headers.Cookie = jar.cookie;
  if (csrf) headers['X-CSRF-Token'] = csrf;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const setCookie = parseSetCookie(res);
  if (setCookie) jar.cookie = setCookie;

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }
  return { status: res.status, data };
}

async function main() {
  const jar = { cookie: '' };
  const email = `smoke_${Date.now()}@example.com`;
  const password = 'SecurePass1';
  const results = [];

  function log(name, ok, detail) {
    results.push({ name, ok, detail });
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  }

  try {
    let r = await request(jar, 'GET', '/api/health');
    log('health', r.status === 200 && r.data.day === 3, `day=${r.data && r.data.day}`);

    r = await request(jar, 'GET', '/api/csrf-token');
    const csrf = r.data && r.data.csrfToken;
    log('csrf-token', r.status === 200 && Boolean(csrf));

    r = await request(jar, 'POST', '/api/auth/register', {
      csrf,
      body: { email, password },
    });
    let token = r.data && r.data.csrfToken;
    log('register', r.status === 201 && r.data.user.email === email);

    r = await request(jar, 'GET', '/api/currency/rates?base=GBP');
    log(
      'currency rates (auth)',
      r.status === 200 && r.data.rates && r.data.source,
      `source=${r.data && r.data.source} date=${r.data && r.data.rateDate}`
    );

    r = await request(jar, 'POST', '/api/currency/convert', {
      csrf: token,
      body: { amount: 10, from: 'GBP', to: 'EUR' },
    });
    log(
      'currency convert',
      r.status === 200 && typeof r.data.converted === 'number' && r.data.converted > 0,
      `10 GBP → ${r.data && r.data.converted} EUR`
    );

    r = await request(jar, 'POST', '/api/currency/convert', {
      csrf: token,
      body: { amount: 10, from: 'GBP', to: 'XXX' },
    });
    log('invalid currency rejected', r.status === 400);

    r = await request(jar, 'POST', '/api/expenses', {
      csrf: token,
      body: {
        amount: 25.5,
        currency: 'GBP',
        category: 'Food',
        description: 'Smoke test',
        expense_date: '2026-10-25',
      },
    });
    const expenseId = r.data && r.data.expense && r.data.expense.id;
    log('create expense', r.status === 201 && Boolean(expenseId));

    r = await request(jar, 'POST', '/api/expenses', {
      csrf: 'invalid-csrf',
      body: {
        amount: 1,
        currency: 'GBP',
        category: 'Food',
        description: 'x',
        expense_date: '2026-10-25',
      },
    });
    log('csrf rejected', r.status === 403);

    r = await request(jar, 'GET', '/api/expenses');
    log('list expenses', r.status === 200 && Array.isArray(r.data.expenses));

    r = await request(jar, 'POST', '/api/auth/logout', { csrf: token, body: {} });
    log('logout', r.status === 200);

    r = await request(jar, 'GET', '/api/currency/rates?base=GBP');
    log('rates require auth after logout', r.status === 401);

    // Provider failure: point at closed local port (connection refused)
    process.env.FRANKFURTER_BASE_URL = 'http://127.0.0.1:9';
    // Failure path is covered in currencyService unit style below via direct import
    const currencyService = require('../src/services/currencyService');
    currencyService.clearRateCache();
    const config = require('../src/config');
    const original = config.frankfurterBaseUrl;
    config.frankfurterBaseUrl = 'http://127.0.0.1:9';
    config.fxTimeoutMs = 1500;
    try {
      await currencyService.fetchRates('GBP', ['EUR'], { allowCache: false });
      log('provider unreachable', false, 'expected throw');
    } catch (err) {
      log('provider unreachable', err.status === 502, err.message);
    } finally {
      config.frankfurterBaseUrl = original;
    }

    const failed = results.filter((x) => !x.ok);
    if (failed.length) {
      console.error(`\n${failed.length} failure(s)`);
      process.exit(1);
    }
    console.log(`\nAll ${results.length} checks passed.`);
  } catch (err) {
    console.error('Smoke runner error:', err.message);
    process.exit(1);
  }
}

main();
