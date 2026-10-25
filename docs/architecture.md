# PocketFlow Architecture

## Components

```
Browser (Client) → Express (Server) → SQLite
                      ↓
              Frankfurter FX API (api.frankfurter.app)
```

| Layer | Responsibility |
|-------|----------------|
| Client | HTML/CSS/JS UI, forms, fetch to same-origin API |
| Server | Auth, sessions, CSRF, validation, business rules, FX proxy |
| SQLite | Users + expenses (owner-scoped) |
| Frankfurter | Live ECB reference rates via backend (no API key) |

## Why same-origin

Client is served by Express. Cookies + CSRF stay simple; no broad CORS.

## Auth (Day 2)

- Argon2id / scrypt password hashes
- Server sessions (`express-session` + SQLite store or memory for dev)
- Session regenerate on login; HttpOnly + SameSite cookies
- CSRF on state-changing cookie-authenticated requests

## FX (Day 3)

- Backend-only calls to Frankfurter
- Timeouts, response validation, clear live vs cached labels
- No fabricated rates on failure

## API sketch

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/auth/register` | No |
| POST | `/api/auth/login` | No |
| POST | `/api/auth/logout` | Yes |
| GET | `/api/auth/me` | Yes |
| GET | `/api/csrf-token` | Session |
| GET/POST | `/api/expenses` | Yes |
| PUT/DELETE | `/api/expenses/:id` | Yes + ownership |
| GET | `/api/currency/rates` | Yes |
| POST | `/api/currency/convert` | Yes |
