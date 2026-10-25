'use strict';

const config = require('../config');
const { CURRENCIES } = require('../validators/common');

/** In-memory rate cache — never presented as live when reused. */
const cache = new Map();

function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

function assertCurrency(code, label = 'Currency') {
  if (typeof code !== 'string' || !CURRENCIES.includes(code.toUpperCase())) {
    const err = new Error(`${label} is not supported`);
    err.status = 400;
    throw err;
  }
  return code.toUpperCase();
}

function cacheKey(base, symbols) {
  return `${base}:${symbols.slice().sort().join(',')}`;
}

function readCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry;
}

function writeCache(key, payload) {
  cache.set(key, {
    ...payload,
    expiresAt: Date.now() + config.fxCacheTtlMs,
    cachedAt: new Date().toISOString(),
  });
}

/**
 * Fetch latest rates from Frankfurter (ECB data).
 * @param {string} base
 * @param {string[]} symbols
 * @param {{ allowCache?: boolean }} options
 */
async function fetchRates(base, symbols, options = {}) {
  const allowCache = options.allowCache !== false;
  const from = assertCurrency(base, 'Base currency');
  const unique = [...new Set(symbols.map((s) => assertCurrency(s, 'Target currency')))].filter(
    (s) => s !== from
  );

  if (unique.length === 0) {
    return {
      base: from,
      rates: { [from]: 1 },
      rateDate: null,
      retrievedAt: new Date().toISOString(),
      source: 'live',
      provider: 'frankfurter',
    };
  }

  const key = cacheKey(from, unique);
  if (allowCache) {
    const hit = readCache(key);
    if (hit) {
      return {
        base: hit.base,
        rates: { ...hit.rates, [from]: 1 },
        rateDate: hit.rateDate,
        retrievedAt: hit.cachedAt,
        source: 'cache',
        provider: 'frankfurter',
      };
    }
  }

  const url = new URL(`${config.frankfurterBaseUrl}/latest`);
  url.searchParams.set('from', from);
  url.searchParams.set('to', unique.join(','));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.fxTimeoutMs);

  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch (err) {
    const failed = new Error(
      err.name === 'AbortError'
        ? 'Exchange-rate request timed out'
        : 'Unable to reach exchange-rate provider'
    );
    failed.status = 502;
    throw failed;
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) {
    const err = new Error(`Exchange-rate provider returned HTTP ${response.status}`);
    err.status = 502;
    throw err;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    const err = new Error('Exchange-rate provider returned invalid JSON');
    err.status = 502;
    throw err;
  }

  if (!data || typeof data !== 'object' || typeof data.rates !== 'object' || data.rates === null) {
    const err = new Error('Exchange-rate provider returned an unexpected response');
    err.status = 502;
    throw err;
  }

  const rates = { [from]: 1 };
  for (const symbol of unique) {
    const rate = data.rates[symbol];
    if (typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
      const err = new Error(`No valid rate available for ${symbol}`);
      err.status = 502;
      throw err;
    }
    rates[symbol] = rate;
  }

  const rateDate = typeof data.date === 'string' ? data.date : null;
  const retrievedAt = new Date().toISOString();

  writeCache(key, { base: from, rates, rateDate });

  return {
    base: from,
    rates,
    rateDate,
    retrievedAt,
    source: 'live',
    provider: 'frankfurter',
  };
}

/**
 * Convert amount using provider rates.
 * Rates from fetchRates(base=to): rates[from] = units of `from` per 1 `to`.
 * So amount_in_to = amount_in_from / rates[from].
 */
async function convertAmount(amount, fromCurrency, toCurrency, options = {}) {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
    const err = new Error('Amount must be a non-negative number');
    err.status = 400;
    throw err;
  }

  const from = assertCurrency(fromCurrency, 'From currency');
  const to = assertCurrency(toCurrency, 'To currency');

  if (from === to) {
    return {
      amount: roundMoney(amount),
      from,
      to,
      rate: 1,
      converted: roundMoney(amount),
      rateDate: null,
      retrievedAt: new Date().toISOString(),
      source: 'identity',
      provider: 'local',
    };
  }

  const bundle = await fetchRates(to, [from], options);
  const rateFromPerTo = bundle.rates[from];
  if (typeof rateFromPerTo !== 'number' || rateFromPerTo <= 0) {
    const err = new Error(`Rate unavailable for ${from} → ${to}`);
    err.status = 502;
    throw err;
  }

  // 1 `to` = rateFromPerTo `from`  =>  1 `from` = 1/rateFromPerTo `to`
  const rate = 1 / rateFromPerTo;
  const converted = roundMoney(amount * rate);

  return {
    amount: roundMoney(amount),
    from,
    to,
    rate: Number(rate.toFixed(8)),
    converted,
    rateDate: bundle.rateDate,
    retrievedAt: bundle.retrievedAt,
    source: bundle.source,
    provider: bundle.provider,
  };
}

function clearRateCache() {
  cache.clear();
}

module.exports = {
  fetchRates,
  convertAmount,
  roundMoney,
  clearRateCache,
  supportedCurrencies: CURRENCIES,
};
