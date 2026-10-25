# Version control (branches)

## Branches

| Branch | Meaning |
|--------|---------|
| `main` | Stable line used for the release tag |
| `develop` | Integration / polish line (merged into `main`) |
| `feat/ui-foundation` | Snapshot after Day 1 UI |
| `feat/authentication` | Snapshot when sessions/auth landed |
| `feat/expenses` | Snapshot when expense CRUD + UI wiring landed |
| `feat/currency` | Snapshot when Frankfurter + tests landed |

Feature branches point at earlier commits so you can show history in the video (`git log --oneline --decorate --graph --all`).

## Why not only `main`?

Commits alone are enough to work, but named branches make the four themes easier to explain: setup → auth → expenses → currency → release.

## Useful commands for the video

```bash
git branch -v
git log --oneline --decorate --graph --all -20
git show v1.0.0
```
