'use strict';

const { getDb } = require('../db/connection');
const { validateExpenseBody } = require('../validators/common');

function mapExpense(row) {
  if (!row) return null;
  return {
    id: row.id,
    amount: row.amount,
    currency: row.currency,
    category: row.category,
    description: row.description,
    expense_date: row.expense_date,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function listExpenses(userId, category) {
  const db = getDb();
  if (category) {
    return db
      .prepare(
        `SELECT * FROM expenses
         WHERE user_id = ? AND category = ?
         ORDER BY expense_date DESC, id DESC`
      )
      .all(userId, category)
      .map(mapExpense);
  }

  return db
    .prepare(
      `SELECT * FROM expenses
       WHERE user_id = ?
       ORDER BY expense_date DESC, id DESC`
    )
    .all(userId)
    .map(mapExpense);
}

// Always filter by user_id so one account can't read another person's rows.
function getExpenseForUser(userId, expenseId) {
  return mapExpense(
    getDb()
      .prepare('SELECT * FROM expenses WHERE id = ? AND user_id = ?')
      .get(expenseId, userId)
  );
}

function createExpense(userId, body) {
  const parsed = validateExpenseBody(body);
  if (!parsed.ok) {
    const err = new Error(parsed.error);
    err.status = 400;
    throw err;
  }

  const { amount, currency, category, description, expense_date } = parsed.value;
  const result = getDb()
    .prepare(
      `INSERT INTO expenses (user_id, amount, currency, category, description, expense_date)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(userId, amount, currency, category, description, expense_date);

  return getExpenseForUser(userId, result.lastInsertRowid);
}

function updateExpense(userId, expenseId, body) {
  const existing = getExpenseForUser(userId, expenseId);
  if (!existing) {
    const err = new Error('Expense not found');
    err.status = 404;
    throw err;
  }

  const parsed = validateExpenseBody(body);
  if (!parsed.ok) {
    const err = new Error(parsed.error);
    err.status = 400;
    throw err;
  }

  const { amount, currency, category, description, expense_date } = parsed.value;
  getDb()
    .prepare(
      `UPDATE expenses
       SET amount = ?, currency = ?, category = ?, description = ?, expense_date = ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND user_id = ?`
    )
    .run(amount, currency, category, description, expense_date, expenseId, userId);

  return getExpenseForUser(userId, expenseId);
}

function deleteExpense(userId, expenseId) {
  const result = getDb()
    .prepare('DELETE FROM expenses WHERE id = ? AND user_id = ?')
    .run(expenseId, userId);

  if (result.changes === 0) {
    const err = new Error('Expense not found');
    err.status = 404;
    throw err;
  }
}

function summariseExpenses(userId) {
  const rows = listExpenses(userId);
  const now = new Date();
  const monthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

  const totalsByCurrency = {};
  const monthTotalsByCurrency = {};
  const byCategory = {};

  for (const row of rows) {
    totalsByCurrency[row.currency] = (totalsByCurrency[row.currency] || 0) + row.amount;
    byCategory[row.category] = (byCategory[row.category] || 0) + row.amount;
    if (row.expense_date.startsWith(monthPrefix)) {
      monthTotalsByCurrency[row.currency] =
        (monthTotalsByCurrency[row.currency] || 0) + row.amount;
    }
  }

  return {
    count: rows.length,
    totalsByCurrency,
    monthTotalsByCurrency,
    byCategory,
  };
}

module.exports = {
  listExpenses,
  getExpenseForUser,
  createExpense,
  updateExpense,
  deleteExpense,
  summariseExpenses,
};
