# PocketFlow

**PocketFlow: A Personal Finance Management and Currency Conversion Platform**

University software engineering assignment — expenses, sessions auth, and live FX via Frankfurter.

## Stack

| Layer | Tech |
|-------|------|
| Client | HTML, CSS, JavaScript |
| Server | Node.js, Express |
| DB | SQLite (`better-sqlite3`) |
| Auth | Sessions, Argon2id, CSRF |
| FX | Frankfurter (backend only) |

## Quick start

```bash
cd Server
npm install
copy .env.example .env   # Windows; set a real SESSION_SECRET
npm start
```

Open http://localhost:3000

## Tests

Server must be running:

```bash
cd Server
npm test
```

## Docs

- [Architecture](docs/architecture.md) · [Diagram](docs/architecture-diagram.md)
- [Schema](docs/schema.md) · [API](docs/api.md)
- [Currency](docs/currency.md) · [Testing](docs/testing.md)
- [Security review](docs/security-review.md)
- [Acknowledgements](docs/acknowledgements.md)
- [Video plan](docs/video-plan.md)

## Assignment themes (evidence)

1. **Version control** — `main` / `develop` / feature branches, commits, tag `v1.0.0` (see [version-control.md](docs/version-control.md))
2. **Event-driven** — form listeners + async `fetch` in `Client/js/`
3. **Interoperability** — JSON HTTP Client↔Server; Frankfurter from backend
4. **Virtual identity** — register/login, hashed passwords, sessions, ownership

## Limitations

- In-memory sessions; demo `SESSION_SECRET` for local only
- Display conversion uses **current** rates (not historical)
- Currencies: GBP, EUR, USD, INR (NPR not on Frankfurter/ECB)

## License

Coursework — not production software.
