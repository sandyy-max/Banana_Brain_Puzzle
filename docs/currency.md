# Currency conversion (Frankfurter)

## Provider

- API: [Frankfurter](https://www.frankfurter.app/) (`https://api.frankfurter.app`)
- Data source: European Central Bank reference rates
- Auth: none (no API key in frontend or backend)
- Attribution: display that rates come from Frankfurter / ECB

## PocketFlow behaviour

- All FX HTTP calls run on the **backend** only
- Timeouts (`FX_TIMEOUT_MS`, default 8s)
- Response shape and positive numeric rates are validated
- Short in-memory cache (`FX_CACHE_TTL_MS`); UI labels **live** vs **cached**
- Failures return an error — rates are never fabricated
- Display conversion does **not** change stored expense amounts/currencies

## Supported codes in this app

`GBP`, `EUR`, `USD`, `INR`

NPR is not published by Frankfurter/ECB, so INR is used for a working live conversion demo.

## Endpoints

- `GET /api/currency/rates?base=GBP&symbols=EUR,USD,INR`
- `POST /api/currency/convert` `{ amount, from, to, refresh? }`
- `GET /api/currency/currencies`
