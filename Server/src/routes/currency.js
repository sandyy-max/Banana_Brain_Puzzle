'use strict';

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { isPlainObject, CURRENCIES } = require('../validators/common');
const currencyService = require('../services/currencyService');

const router = express.Router();

router.use(requireAuth);

router.get('/currencies', (_req, res) => {
  res.json({
    currencies: CURRENCIES,
    provider: 'frankfurter',
    attribution: 'Rates from Frankfurter (ECB reference rates). Not for trading decisions.',
  });
});

router.get('/rates', async (req, res, next) => {
  try {
    const base = (req.query.base || 'GBP').toString().toUpperCase();
    const symbolsParam = req.query.symbols;
    const symbols = symbolsParam
      ? String(symbolsParam)
          .split(',')
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      : CURRENCIES.filter((c) => c !== base);

    const refresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const bundle = await currencyService.fetchRates(base, symbols, { allowCache: !refresh });
    res.json(bundle);
  } catch (err) {
    next(err);
  }
});

router.post('/convert', async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Request body must be a JSON object' });
    }

    const amount = Number(req.body.amount);
    const from = req.body.from;
    const to = req.body.to;
    const refresh = Boolean(req.body.refresh);

    const result = await currencyService.convertAmount(amount, from, to, {
      allowCache: !refresh,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
