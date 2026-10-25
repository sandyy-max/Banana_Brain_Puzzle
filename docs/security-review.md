# Security review (Day 4)

| Area | Status |
|------|--------|
| Argon2id password hashing | OK |
| Session regenerate on login/register | OK |
| HttpOnly + SameSite cookies | OK |
| CSRF on mutating `/api/*` | OK (timing-safe compare) |
| Parameterised SQL + ownership | OK |
| XSS (no innerHTML for user data) | OK |
| Helmet CSP / no stack traces | OK |
| Auth rate limit | OK |
| FX failures not fabricated | OK |
| `.env` / DB gitignored | OK |

## Residual risks / limits

- In-memory sessions (lost on restart; not multi-instance)
- Default `SESSION_SECRET` only for local dev
- Display FX uses current rates, not expense-date history
- NPR not available via Frankfurter (INR used instead)
- App not claimed fully secure — suitable for coursework demo
