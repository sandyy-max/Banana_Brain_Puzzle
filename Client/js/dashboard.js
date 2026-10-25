'use strict';

let expenses = [];
let editingId = null;
let submitting = false;
let rateBundle = null;
let displayCurrency = 'GBP';

function money(amount, currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
  } catch {
    return `${Number(amount).toFixed(2)} ${currency}`;
  }
}

function setFormStatus(type, message) {
  const el = document.getElementById('form-status');
  el.className = `msg msg-${type}`;
  el.textContent = message;
}

function setFxNote(type, message) {
  const el = document.getElementById('fx-note');
  el.className = `msg msg-${type}`;
  el.textContent = message;
}

/**
 * Rates are fetched with base = display currency.
 * rates[from] = units of `from` per 1 display unit.
 * converted = amount / rates[from]
 */
function convertToDisplay(amount, fromCurrency) {
  if (!rateBundle || !rateBundle.rates) return null;
  if (fromCurrency === displayCurrency) {
    return Math.round(Number(amount) * 100) / 100;
  }
  const rate = rateBundle.rates[fromCurrency];
  if (typeof rate !== 'number' || rate <= 0) return null;
  return Math.round((Number(amount) / rate) * 100) / 100;
}

function renderTransactions(rows) {
  const body = document.getElementById('tx-body');
  const empty = document.getElementById('tx-empty');
  body.replaceChildren();

  if (!rows.length) {
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');

  for (const row of rows) {
    const tr = document.createElement('tr');

    const converted = convertToDisplay(row.amount, row.currency);
    let amountLabel = money(row.amount, row.currency);
    if (converted != null && row.currency !== displayCurrency) {
      amountLabel = `${money(converted, displayCurrency)} (stored ${money(row.amount, row.currency)})`;
    } else if (converted != null) {
      amountLabel = money(converted, displayCurrency);
    }

    for (const text of [row.expense_date, row.description || '', row.category, amountLabel]) {
      const td = document.createElement('td');
      td.textContent = text;
      tr.appendChild(td);
    }

    const actions = document.createElement('td');
    actions.className = 'row-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-secondary';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => startEdit(row));

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => deleteExpense(row.id));

    actions.append(editBtn, delBtn);
    tr.appendChild(actions);
    body.appendChild(tr);
  }
}

function renderCategorySummary(rows) {
  const list = document.getElementById('category-summary');
  list.replaceChildren();
  const totals = {};
  let missing = false;

  for (const row of rows) {
    const converted = convertToDisplay(row.amount, row.currency);
    if (converted == null) {
      missing = true;
      continue;
    }
    totals[row.category] = (totals[row.category] || 0) + converted;
  }

  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    const li = document.createElement('li');
    li.textContent = missing
      ? 'Category totals unavailable — exchange rates not loaded.'
      : 'No category data yet.';
    list.appendChild(li);
    return;
  }

  for (const [category, total] of entries) {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = category;
    const value = document.createElement('strong');
    value.textContent = money(total, displayCurrency);
    li.append(name, value);
    list.appendChild(li);
  }
}

function updateSummary(rows) {
  let total = 0;
  let monthTotal = 0;
  let missing = false;
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  for (const row of rows) {
    const converted = convertToDisplay(row.amount, row.currency);
    if (converted == null) {
      missing = true;
      continue;
    }
    total += converted;
    if (row.expense_date.startsWith(monthPrefix)) monthTotal += converted;
  }

  document.getElementById('sum-total').textContent = missing && !rows.length
    ? money(0, displayCurrency)
    : missing && total === 0 && rows.length
      ? 'Rates unavailable'
      : money(total, displayCurrency);
  document.getElementById('sum-month').textContent =
    missing && monthTotal === 0 && rows.some((r) => r.expense_date.startsWith(monthPrefix))
      ? 'Rates unavailable'
      : money(monthTotal, displayCurrency);
  document.getElementById('sum-count').textContent = String(rows.length);

  const hintTotal = document.querySelector('#sum-total')?.parentElement?.querySelector('.hint');
  if (hintTotal) {
    hintTotal.textContent = `Display conversion to ${displayCurrency} (stored amounts unchanged)`;
  }
}

function applyFilter() {
  const category = document.getElementById('filter-category').value;
  const rows = category ? expenses.filter((r) => r.category === category) : expenses;
  renderTransactions(rows);
  renderCategorySummary(rows);
  updateSummary(rows);
}

function startEdit(row) {
  editingId = row.id;
  const form = document.getElementById('expense-form');
  form.amount.value = row.amount;
  form.currency.value = row.currency;
  form.category.value = row.category;
  form.description.value = row.description || '';
  form.expense_date.value = row.expense_date;
  document.getElementById('form-heading').textContent = 'Edit expense';
  form.querySelector('button[type="submit"]').textContent = 'Update expense';
  setFormStatus('info', `Editing expense #${row.id}.`);
  form.amount.focus();
}

function resetForm() {
  editingId = null;
  const form = document.getElementById('expense-form');
  form.reset();
  form.expense_date.value = new Date().toISOString().slice(0, 10);
  document.getElementById('form-heading').textContent = 'Add expense';
  form.querySelector('button[type="submit"]').textContent = 'Save expense';
}

async function loadRates(refresh = false) {
  displayCurrency = document.getElementById('display-currency').value;
  const q = new URLSearchParams({ base: displayCurrency });
  if (refresh) q.set('refresh', '1');
  try {
    rateBundle = await window.api.get(`/api/currency/rates?${q.toString()}`);
    const sourceLabel =
      rateBundle.source === 'cache'
        ? 'Cached rates (not a fresh live pull)'
        : rateBundle.source === 'live'
          ? 'Live rates'
          : 'Rates';
    const when = rateBundle.rateDate ? `ECB date ${rateBundle.rateDate}` : 'date n/a';
    const retrieved = rateBundle.retrievedAt
      ? `retrieved ${new Date(rateBundle.retrievedAt).toLocaleString()}`
      : '';
    setFxNote(
      rateBundle.source === 'cache' ? 'warn' : 'info',
      `${sourceLabel} via Frankfurter · base ${rateBundle.base} · ${when}${retrieved ? ` · ${retrieved}` : ''}. Display only — stored transactions are unchanged.`
    );
  } catch (err) {
    rateBundle = null;
    setFxNote('error', `Currency rates unavailable: ${err.message}. Showing stored amounts only.`);
  }
}

async function loadExpenses() {
  setFormStatus('info', 'Loading…');
  const category = document.getElementById('filter-category').value;
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  const data = await window.api.get(`/api/expenses${query}`);
  expenses = data.expenses || [];
  applyFilter();
  setFormStatus('success', 'Up to date.');
}

async function deleteExpense(id) {
  if (!window.confirm('Delete this expense?')) return;
  try {
    await window.api.delete(`/api/expenses/${id}`);
    if (editingId === id) resetForm();
    await loadExpenses();
    setFormStatus('success', 'Expense deleted.');
  } catch (err) {
    setFormStatus('error', err.message || 'Delete failed');
  }
}

async function requireSession() {
  const data = await window.api.get('/api/auth/me');
  document.getElementById('user-label').textContent = data.user.email;
  document.getElementById('btn-logout').disabled = false;
}

(async function initDashboard() {
  const dateInput = document.querySelector('#expense-form [name="expense_date"]');
  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }

  const lead = document.querySelector('.page-lead');
  if (lead) {
    lead.textContent =
      'Track spending, filter transactions, and convert display amounts using live Frankfurter rates.';
  }

  document.getElementById('filter-category').addEventListener('change', async () => {
    try {
      await loadExpenses();
    } catch (err) {
      setFormStatus('error', err.message);
    }
  });

  document.getElementById('display-currency').addEventListener('change', async () => {
    await loadRates(false);
    applyFilter();
  });

  document.getElementById('btn-logout').addEventListener('click', async () => {
    try {
      await window.api.post('/api/auth/logout', {});
      window.api.clearCsrf();
      window.location.href = '/index.html';
    } catch (err) {
      setFormStatus('error', err.message || 'Logout failed');
    }
  });

  document.getElementById('expense-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    submitting = true;
    const form = e.target;
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;

    const payload = {
      amount: Number(form.amount.value),
      currency: form.currency.value,
      category: form.category.value,
      description: form.description.value,
      expense_date: form.expense_date.value,
    };

    try {
      if (editingId) {
        await window.api.put(`/api/expenses/${editingId}`, payload);
        setFormStatus('success', 'Expense updated.');
      } else {
        await window.api.post('/api/expenses', payload);
        setFormStatus('success', 'Expense saved.');
      }
      resetForm();
      await loadExpenses();
    } catch (err) {
      setFormStatus('error', err.message || 'Save failed');
    } finally {
      submitting = false;
      btn.disabled = false;
    }
  });

  try {
    await window.api.ensureCsrf();
    await requireSession();
    await loadRates(true);
    await loadExpenses();
  } catch (err) {
    if (err.status === 401) {
      window.location.href = '/index.html';
      return;
    }
    setFormStatus('error', err.message || 'Failed to load dashboard');
  }
})();
