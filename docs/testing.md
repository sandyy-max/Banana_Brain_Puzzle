# Testing evidence (Day 3)

## Automated smoke

With the server running on port 3000:

```bash
cd Server
node tests/smoke-day3.js
```

Covers: CSRF, register/login, expenses CRUD, currency rates/convert, bad CSRF, invalid convert, unauthenticated access, logout.

## Manual / browser

1. Register → dashboard loads real expenses
2. Change display currency → amounts update; note shows live/cached + rate date
3. Add/edit/delete expense; summaries update
4. Log out → dashboard redirects to sign-in
5. DevTools Network: `/api/currency/rates` from same origin only

## Known limitations

- In-memory FX cache resets on server restart
- Mixed historical expenses use **current** rates for display (not historical rate on expense date)
- Frankfurter weekend/holiday dates may lag to last business day
