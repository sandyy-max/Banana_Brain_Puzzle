# API (Day 2)

All mutating requests need header `X-CSRF-Token` (from `GET /api/csrf-token` or auth response). Cookies: `connect.sid` (HttpOnly, SameSite=Lax).

| Method | Path | Auth | Notes |
|--------|------|------|-------|
| GET | `/api/health` | No | Health |
| GET | `/api/csrf-token` | Session | Issues/returns CSRF |
| POST | `/api/auth/register` | No | `{ email, password }` → 201 |
| POST | `/api/auth/login` | No | regenerates session |
| POST | `/api/auth/logout` | Yes | destroys session |
| GET | `/api/auth/me` | Yes | current user |
| GET | `/api/expenses` | Yes | `?category=` optional |
| POST | `/api/expenses` | Yes | create |
| GET | `/api/expenses/:id` | Yes | owner only |
| PUT | `/api/expenses/:id` | Yes | owner only |
| DELETE | `/api/expenses/:id` | Yes | owner only |
| GET | `/api/currency/currencies` | Yes | supported codes |
| GET | `/api/currency/rates` | Yes | `?base=&symbols=&refresh=` |
| POST | `/api/currency/convert` | Yes | `{ amount, from, to }` |

See [currency.md](currency.md) for Frankfurter details.
