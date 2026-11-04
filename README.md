# Banana Brain

CIS046-3 puzzle game. Log in, solve Banana API pictures, keep score.

## Run

```powershell
cd d:\Level_6\SoE_Assignment\Puzzle
copy .env.example .env
npm install
npm start
```

Open http://localhost:3000 — you will be sent to **login**. Register, then play.

`npm test` runs the automated checks.

## What you can do

- Register / log in / log out (required before play)
- Easy / Medium / Hard
- Optional computer opponent
- Daily challenge: finish a game with 20+ points → 15 coins, once per day
- Leaderboard, profile, history, mute sound

## Stack

Browser (HTML/CSS/JS) → Express → PostgreSQL (PGlite by default, or `DATABASE_URL` for a real server) → Banana API

Puzzle **solutions stay on the server**. Coins are awarded only on the server.

If `DATABASE_URL` is empty, PGlite stores data in `Server/data/pglite` (PostgreSQL SQL, no Postgres install). Old SQLite files are copied on first start if present, then left in place.

## Licence

MIT. Made with love by Sandhya.
