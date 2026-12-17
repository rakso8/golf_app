# Changelog

## 2026-12-17 — Home card score fix

- Hem: the "Pågående runda" card now shows the latest score (every completed hole counts) instead of the score from before the current hole.

## 2026-12-17 — Spec fix

- `SPEC.md` §6: Kungsbacka GK is par 72 (the hole table adds up to 72), not 71. Text only; the app already showed 72.

## 2026-12-15 — Stage 1: the app

- **Project setup:** Vite + React + TypeScript scaffold, Vitest, oxlint. Vite `base` is `/golf_app/` for GitHub Pages.
- **Calculations** (`src/game/`): handicap strokes, Stableford poäng, the 4 contests, sweep, doubling with warnings, running score, tee order and money settlement. Pure functions with unit tests, including the §9 example round (Blå wins by 34).
- **Database** (`src/db/`): Dexie database `umbriago` v1 behind a repository module. Kungsbacka GK is seeded on first run. Every tap saves at once and bumps `updatedAt`. Deleting only sets a `deleted` marker. Backup export/import: versioned file, merge (newest `updatedAt` wins, preview first) and replace all (confirm). Tests use `fake-indexeddb` and also play the §9 round through the save functions.
- **Screens** (all Swedish, design C · Fairway): Installera först (iPhone Safari tab), Hem, Ny runda, Hål, Scorekort, Slutresultat, Historik, Spelare, Banor (with par/index validation), Regler, Säkerhetskopia. Also the 14-day backup banner, `navigator.storage.persist()`, light/dark from the phone setting, and the wide PC layout at ≥ 900 px (sidebar, hole and scorecard side by side, lists in two columns).
- **PWA:** vite-plugin-pwa (offline, home-screen name "Umbriago", app icons generated from `public/icon.svg` with `npx pwa-assets-generator`). New versions install themselves.
- **Deploy:** `.github/workflows/deploy.yml` tests, builds and publishes to GitHub Pages on every push to `main` (Pages source must be set to "GitHub Actions").

## 2026-12-15 — Design mockups

- Added `design/mockups.html`: a self-contained page with three style directions (A · Klubbhus, B · Scorekort, C · Fairway), each showing Hem, Ny runda, Hål, Scorekort and Slutresultat at iPhone size in light and dark, plus a wide PC layout. Sample data only (Kungsbacka GK, example round from §9, invented names). The hole screens can be tapped through and recalculate with the real rules.
- Chose direction **C · Fairway** and added `SPEC.md` §11 Visual design: colour tokens (light + dark), typography, spacing, components and motion.

## 2026-12-15 — Spec

- Added `SPEC.md`: Umbriago rules and exact calculations, data model, screens, delivery stages, test fixture from the rules sheet, decision log.
- Added `.gitignore` that blocks personal files (`*.xlsx`, `*.csv`, `*.backup.json`, `backups/`) and build output.
