'use strict';

const express = require('express');
const expenseService = require('../services/expenseService');
const { requireAuth } = require('../middleware/auth');
const { CATEGORIES } = require('../validators/common');

const router = express.Router();

router.use(requireAuth);

router.get('/', (req, res, next) => {
  try {
    const category = req.query.category;
    if (category != null && category !== '' && !CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Invalid category filter' });
    }
    const expenses = expenseService.listExpenses(
      req.session.userId,
      category || undefined
    );
    const summary = expenseService.summariseExpenses(req.session.userId);
    res.json({ expenses, summary });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid expense id' });
    }
    const expense = expenseService.getExpenseForUser(req.session.userId, id);
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    res.json({ expense });
  } catch (err) {
    next(err);
  }
});

router.post('/', (req, res, next) => {
  try {
    const expense = expenseService.createExpense(req.session.userId, req.body);
    res.status(201).json({ expense });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid expense id' });
    }
    const expense = expenseService.updateExpense(req.session.userId, id, req.body);
    res.json({ expense });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: 'Invalid expense id' });
    }
    expenseService.deleteExpense(req.session.userId, id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
