# Changelog

## 2026-12-15 — Design mockups

- Added `design/mockups.html`: a self-contained page with three style directions (A · Klubbhus, B · Scorekort, C · Fairway), each showing Hem, Ny runda, Hål, Scorekort and Slutresultat at iPhone size in light and dark, plus a wide PC layout. Sample data only (Kungsbacka GK, example round from §9, invented names). The hole screens can be tapped through and recalculate with the real rules.
- Chose direction **C · Fairway** and added `SPEC.md` §11 Visual design: colour tokens (light + dark), typography, spacing, components and motion.

## 2026-12-15 — Spec

- Added `SPEC.md`: Umbriago rules and exact calculations, data model, screens, delivery stages, test fixture from the rules sheet, decision log.
- Added `.gitignore` that blocks personal files (`*.xlsx`, `*.csv`, `*.backup.json`, `backups/`) and build output.
