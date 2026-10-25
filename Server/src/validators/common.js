'use strict';

const CATEGORIES = Object.freeze([
  'Food',
  'Transport',
  'Housing',
  'Utilities',
  'Entertainment',
  'Health',
  'Other',
]);

// Frankfurter/ECB does not publish NPR — INR is used instead for live conversion.
const CURRENCIES = Object.freeze(['GBP', 'EUR', 'USD', 'INR']);

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function normalizeEmail(email) {
  if (typeof email !== 'string') return null;
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || trimmed.length > 254) return null;
  // Practical email check — not full RFC
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return null;
  return trimmed;
}

function validatePassword(password) {
  if (typeof password !== 'string') {
    return { ok: false, error: 'Password is required' };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, error: 'Password must be 8–128 characters' };
  }
  return { ok: true };
}

function validateAmount(amount) {
  const n = typeof amount === 'number' ? amount : Number(amount);
  if (!Number.isFinite(n) || n <= 0) {
    return { ok: false, error: 'Amount must be a number greater than 0' };
  }
  if (n > 1_000_000_000) {
    return { ok: false, error: 'Amount is too large' };
  }
  const rounded = Math.round(n * 100) / 100;
  if (Math.abs(n - rounded) > 1e-8) {
    return { ok: false, error: 'Amount may have at most 2 decimal places' };
  }
  return { ok: true, value: rounded };
}

function validateCurrency(currency) {
  if (typeof currency !== 'string') {
    return { ok: false, error: 'Currency is required' };
  }
  const code = currency.trim().toUpperCase();
  if (!CURRENCIES.includes(code)) {
    return { ok: false, error: 'Unsupported currency' };
  }
  return { ok: true, value: code };
}

function validateCategory(category) {
  if (typeof category !== 'string' || !CATEGORIES.includes(category)) {
    return { ok: false, error: 'Invalid category' };
  }
  return { ok: true, value: category };
}

function validateDescription(description) {
  if (description == null || description === '') {
    return { ok: true, value: '' };
  }
  if (typeof description !== 'string') {
    return { ok: false, error: 'Description must be text' };
  }
  const trimmed = description.trim();
  if (trimmed.length > 200) {
    return { ok: false, error: 'Description must be 200 characters or fewer' };
  }
  return { ok: true, value: trimmed };
}

function validateExpenseDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: 'Date must be YYYY-MM-DD' };
  }
  const [y, m, d] = date.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  if (
    parsed.getUTCFullYear() !== y ||
    parsed.getUTCMonth() !== m - 1 ||
    parsed.getUTCDate() !== d
  ) {
    return { ok: false, error: 'Date is not a valid calendar day' };
  }
  return { ok: true, value: date };
}

function validateExpenseBody(body) {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'Request body must be a JSON object' };
  }

  const amount = validateAmount(body.amount);
  if (!amount.ok) return amount;

  const currency = validateCurrency(body.currency);
  if (!currency.ok) return currency;

  const category = validateCategory(body.category);
  if (!category.ok) return category;

  const description = validateDescription(body.description);
  if (!description.ok) return description;

  const expenseDate = validateExpenseDate(body.expense_date);
  if (!expenseDate.ok) return expenseDate;

  return {
    ok: true,
    value: {
      amount: amount.value,
      currency: currency.value,
      category: category.value,
      description: description.value,
      expense_date: expenseDate.value,
    },
  };
}

module.exports = {
  CATEGORIES,
  CURRENCIES,
  isPlainObject,
  normalizeEmail,
  validatePassword,
  validateExpenseBody,
};
