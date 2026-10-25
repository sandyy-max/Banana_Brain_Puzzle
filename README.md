# PocketFlow

Personal finance management and currency conversion (university SoE assignment).

## Stack

- Client: HTML, CSS, JavaScript
- Server: Node.js + Express
- Database: SQLite (Day 2)
- FX: Frankfurter API via backend (GBP/EUR/USD/INR)

## Run locally

```bash
cd Server
npm install
npm start
```

Open http://localhost:3000 — register, then manage expenses on the dashboard.

## Tests

```bash
cd Server
npm test
```

(Server must already be running.)

## Docs

- [Architecture](docs/architecture.md)
- [Schema](docs/schema.md)
- [API](docs/api.md)
- [Currency / Frankfurter](docs/currency.md)
- [Testing](docs/testing.md)
