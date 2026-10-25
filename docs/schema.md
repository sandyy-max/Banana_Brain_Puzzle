# Database schema (Day 2)

## users

| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| email | TEXT UNIQUE NOT NULL | normalised lowercase |
| password_hash | TEXT NOT NULL | never plaintext |
| created_at | TEXT NOT NULL | ISO UTC |

## expenses

| Column | Type | Notes |
|--------|------|-------|
| id | INTEGER PK | |
| user_id | INTEGER NOT NULL FK → users(id) ON DELETE CASCADE | |
| amount | REAL NOT NULL | > 0, validated precision |
| currency | TEXT NOT NULL | ISO 4217 (3 letters) |
| category | TEXT NOT NULL | allowlist |
| description | TEXT | length-capped |
| expense_date | TEXT NOT NULL | YYYY-MM-DD |
| created_at / updated_at | TEXT NOT NULL | |

Indexes: `expenses(user_id)`, `expenses(user_id, expense_date)`.

Foreign keys enabled on every connection.
