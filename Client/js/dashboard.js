'use strict';

let expenses = [];
let editingId = null;
let submitting = false;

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

function formatTotals(byCurrency) {
  const entries = Object.entries(byCurrency || {});
  if (!entries.length) return money(0, 'GBP');
  return entries.map(([cur, total]) => money(total, cur)).join(' · ');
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
    for (const text of [row.expense_date, row.description, row.category, money(row.amount, row.currency)]) {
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

function renderCategorySummary(byCategory) {
  const list = document.getElementById('category-summary');
  list.replaceChildren();
  const entries = Object.entries(byCategory || {}).sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    const li = document.createElement('li');
    li.textContent = 'No category data yet.';
    list.appendChild(li);
    return;
  }
  for (const [category, total] of entries) {
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = category;
    const value = document.createElement('strong');
    value.textContent = Number(total).toFixed(2);
    value.title = 'Sum of stored amounts (mixed currencies not converted yet)';
    li.append(name, value);
    list.appendChild(li);
  }
}

function updateSummary(summary, visibleCount) {
  document.getElementById('sum-total').textContent = formatTotals(summary.totalsByCurrency);
  document.getElementById('sum-month').textContent = formatTotals(summary.monthTotalsByCurrency);
  document.getElementById('sum-count').textContent = String(visibleCount);
}

function applyFilter() {
  const category = document.getElementById('filter-category').value;
  const rows = category ? expenses.filter((r) => r.category === category) : expenses;
  renderTransactions(rows);
  updateSummary(window.__lastSummary || { totalsByCurrency: {}, monthTotalsByCurrency: {} }, rows.length);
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

async function loadExpenses() {
  setFormStatus('info', 'Loading…');
  const category = document.getElementById('filter-category').value;
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  const data = await window.api.get(`/api/expenses${query}`);
  expenses = data.expenses || [];
  window.__lastSummary = data.summary || {};
  renderCategorySummary(data.summary && data.summary.byCategory);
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

  const badge = document.querySelector('.placeholder-badge');
  if (badge) badge.remove();

  const lead = document.querySelector('.page-lead');
  if (lead) {
    lead.textContent = 'Track spending and manage your transactions. Currency conversion arrives on Day 3.';
  }

  document.getElementById('filter-category').addEventListener('change', async () => {
    try {
      await loadExpenses();
    } catch (err) {
      setFormStatus('error', err.message);
    }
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
    await loadExpenses();
  } catch (err) {
    if (err.status === 401) {
      window.location.href = '/index.html';
      return;
    }
    setFormStatus('error', err.message || 'Failed to load dashboard');
  }
})();
