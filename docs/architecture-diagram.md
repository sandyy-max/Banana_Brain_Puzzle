# Architecture diagram

```text
┌──────────────┐   HTTPS/HTTP JSON + session cookie    ┌─────────────────┐
│   Browser    │ ─────────────────────────────────────► │  Express API    │
│  Client/     │ ◄───────────────────────────────────── │  Server/src     │
│  HTML/CSS/JS │         JSON + Set-Cookie              │  auth/expenses/ │
└──────────────┘                                        │  currency       │
                                                        └────────┬────────┘
                                                                 │
                                        parameterised SQL        │  HTTPS GET
                                                                 │
                                                        ┌────────▼────────┐
                                                        │  SQLite         │
                                                        │  users/expenses │
                                                        └─────────────────┘

                                                        ┌─────────────────┐
                                                        │ Frankfurter API │
                                                        │ api.frankfurter │
                                                        │ .app (ECB)      │
                                                        └─────────────────┘
```

**Same origin:** Express serves `Client/` static files → simple cookies/CSRF, no public CORS.
