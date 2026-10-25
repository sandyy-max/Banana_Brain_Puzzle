'use strict';

/** Temporary placeholder rows — replaced by /api/expenses on Day 2. */
const PLACEHOLDER_TRANSACTIONS = [
  {
    id: 1,
    expense_date: '2026-10-20',
    description: 'Groceries (placeholder)',
    category: 'Food',
    amount: 42.5,
    currency: 'GBP',
  },
  {
    id: 2,
    expense_date: '2026-10-18',
    description: 'Bus pass (placeholder)',
    category: 'Transport',
    amount: 65,
    currency: 'GBP',
  },
  {
    id: 3,
    expense_date: '2026-10-12',
    description: 'Electricity (placeholder)',
    category: 'Utilities',
    amount: 88.2,
    currency: 'GBP',
  },
];

function money(amount, currency) {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

function escapeText(value) {
  const el = document.createElement('span');
  el.textContent = value == null ? '' : String(value);
  return el.textContent;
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

    const cells = [
      row.expense_date,
      row.description,
      row.category,
      money(row.amount, row.currency),
    ];

    for (const text of cells) {
      const td = document.createElement('td');
      td.textContent = escapeText(text);
      tr.appendChild(td);
    }

    const actions = document.createElement('td');
    actions.className = 'row-actions';
    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-secondary';
    editBtn.textContent = 'Edit';
    editBtn.disabled = true;
    editBtn.title = 'Enabled after Day 2 API';
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger';
    delBtn.textContent = 'Delete';
    delBtn.disabled = true;
    delBtn.title = 'Enabled after Day 2 API';
    actions.append(editBtn, delBtn);
    tr.appendChild(actions);
    body.appendChild(tr);
  }
}

function renderCategorySummary(rows) {
  const list = document.getElementById('category-summary');
  list.replaceChildren();
  const totals = {};
  for (const row of rows) {
    totals[row.category] = (totals[row.category] || 0) + row.amount;
  }
  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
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
    value.textContent = money(total, 'GBP');
    li.append(name, value);
    list.appendChild(li);
  }
}

function updateSummary(rows) {
  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const year = String(new Date().getFullYear());
  const monthTotal = rows
    .filter((r) => r.expense_date.startsWith(`${year}-${month}`))
    .reduce((sum, r) => sum + r.amount, 0);

  document.getElementById('sum-total').textContent = money(total, 'GBP');
  document.getElementById('sum-month').textContent = money(monthTotal, 'GBP');
  document.getElementById('sum-count').textContent = String(rows.length);
}

function applyFilter() {
  const category = document.getElementById('filter-category').value;
  const rows = category
    ? PLACEHOLDER_TRANSACTIONS.filter((r) => r.category === category)
    : PLACEHOLDER_TRANSACTIONS;
  renderTransactions(rows);
  renderCategorySummary(rows);
  updateSummary(rows);
}

(function initDashboard() {
  const dateInput = document.querySelector('#expense-form [name="expense_date"]');
  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().slice(0, 10);
  }

  document.getElementById('filter-category').addEventListener('change', applyFilter);

  document.getElementById('expense-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const status = document.getElementById('form-status');
    status.className = 'msg msg-info';
    status.textContent = 'Expense API not connected yet (Day 2). Form values validated locally only.';
  });

  applyFilter();

  // Prove backend reachability on Day 1
  if (window.api) {
    window.api
      .get('/api/health')
      .then((data) => {
        console.info('PocketFlow health:', data);
      })
      .catch((err) => {
        console.warn('Health check failed — is the server running?', err.message);
      });
  }
})();
