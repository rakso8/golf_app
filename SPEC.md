# Umbriago — SPEC

Source of truth for the app. Update this file whenever a decision changes.

- **Status:** Step 2 done (mockups made, direction C · Fairway chosen, §11). Next: Step 3, build Stage 1.
- **Last updated:** 2026-12-15

---

## 1. Goal

A personal scorekeeping app for **Umbriago**, a golf betting game for **4 players in 2 teams of 2**. One person (the scorekeeper) keeps score for all four players on one iPhone during the round. The app does all the calculations: handicap strokes, Stableford points (poäng), the 4 contests per hole, the all-four bonus, doubling, the running score and the money settlement at the end.

The app's language is **Swedish**. This spec is in English, with the Swedish UI words given where they matter.

### Out of scope (for now)
- Other golf formats (normal scorecard, 1–3 players, 9-hole rounds).
- Online course lookup, accounts, sharing between people, push notifications.
- Rounds that start on hole 10.
- Keeping the screen awake (decided against: every tap is saved instantly, so unlocking the phone puts you back on the same hole).

---

## 2. Fixed setup

- **PWA**, installed on the **iPhone** via Safari → Share → Add to Home Screen ("Open as Web App" **on**). Runs full-screen and **offline**.
- **Stack:** React + TypeScript + Vite, Dexie (IndexedDB) behind a small repository module (`src/db/`), vite-plugin-pwa. Chart.js only if charts are needed (Stage 2 statistics).
- **Hosting:** **public** GitHub repo `golf_app` + **GitHub Pages**, deployed by a GitHub Actions workflow on every push to `main` (Pages source: "GitHub Actions"; Vite `base` = `/golf_app/`). The host only serves app files. **Data never leaves the device.**
- **Home-screen name:** "Umbriago".
- **Data safety:** `.gitignore` blocks `*.xlsx`, `*.xls`, `*.csv`, `*.backup.json`, `backups/` from day one. Personal source files live outside the repo (the original rules sheet is at `C:\Users\obbel\Documents\golf_app_source\Golfapp.csv`). The repo holds only code.
- **Single user**, no accounts, no server.
- **iOS rules:**
  - The home-screen app's storage is separate from Safari's. In a normal Safari tab on iPhone (not standalone), show an **"install first"** screen with install steps instead of the app, so no data gets saved there.
  - Deleting the home-screen icon deletes the data, so backups matter. Call `navigator.storage.persist()` on start.
- **Backup:** export JSON through the share sheet → iCloud Drive; import on any device. In-app banner when the last backup is older than **14 days**.
- **Two devices from the start:**
  - Every record has `updatedAt`. Deletions are **markers** (`deleted: true`), never hard deletes. The backup format is versioned.
  - **Merge import** (newest `updatedAt` wins per record, with a preview first) and **replace all**.
  - The same app works on the **Windows PC** (installed from Edge/Chrome; on Windows the browser tab and the installed app share storage), with a responsive wide layout.
- **Database upgrades:** always Dexie `version(n).upgrade()` steps that keep existing data. Never clear or recreate the database once the app is in use.

---

## 3. Process and working rules

1. ✅ Grilling → this `SPEC.md`.
2. ✅ Design mockups in a separate chat: self-contained `design/mockups.html`, 2–3 style directions at iPhone size, light and dark, sample data only. Pick one, then add a **Visual design** section here (§11).
3. Build Stage 1 in a new chat, following this spec. Verify in the browser pane, `npm run build` passes, then deploy. Walk through installing on the iPhone.
4. Later stages: mockups first, then build, each in its own chat.

Working rules:
- `SPEC.md` is the source of truth.
- Ask before committing, pushing, making the repo public or enabling Pages. Pushing deploys straight to the phone.
- **Before pushing any change to the data layer, ask the owner to export a fresh backup on the iPhone first.**
- Every commit gets a `CHANGELOG.md` entry.
- The owner is not a developer: explain plainly, with analogies, and give a clear recommendation when asked.

---

## 4. The game: Umbriago rules (as the app applies them)

### 4.1 Golf basics the app relies on
- Each hole has a **par** (3, 4 or 5) and an **index** (1 = hardest … 18 = easiest; each number used exactly once on a course).
- Each player plays the round with a number of **Slag** (extra handicap strokes for this course). The scorekeeper types it in at round start (read from the club's slope table or the Min Golf app).
- **Poäng (Stableford points)** per player per hole are calculated from strokes, par and the extra strokes on that hole (§5).

### 4.2 Teams
Two teams of two, **Blå** and **Orange**, fixed for the whole round. At setup the players are listed in pairs (Blå 1 ↔ Orange 1, Blå 2 ↔ Orange 2). The pairing is used only for the money settlement.

### 4.3 The 4 contests on every hole (1 **punkt** each)
"Punkter" is used instead of "poäng" so the game score isn't confused with Stableford poäng.

1. **Bästa individuella poäng:** the highest Stableford poäng of the four players. If the top score is held only by players of one team (one player, or both teammates), that team wins. If players from both teams share the top score, nobody wins.
2. **Bästa lagpoäng:** each team's two poäng added together. Higher wins. A tie means nobody wins.
3. **Närmast hål:** closest to the hole among balls that reached the green in the right number of strokes: **par 3 → 1 stroke, par 4 → 2, par 5 → 3**. The scorekeeper taps the player, or **"Ingen"** (nobody qualified), which means no punkt.
4. **Birdie:** a player scores one under par **or better** (an eagle counts the same) using **real strokes, without handicap help**. Detected automatically. If both teams have a birdie, it cancels and nobody wins. Two birdies in the same team still give 1 punkt.

### 4.4 Scoring a hole
- **Only the difference counts:** hole punkter = (Blå contests won − Orange contests won).
- **All four (sweep):** if one team wins all 4 contests, the hole counts **double**. A sweep needs a birdie.
- **Doubling multiplier** (§4.5) applies on top: hole value = difference × doubling multiplier × (2 if sweep).
- Example: ×4 from doubling plus a sweep gives 4 × 4 × 2 = 32.

### 4.5 Doubling ("Dubbla")
- Only the team that is **behind** may double. When the score is level, nobody may.
- There is **one double for holes 1–9** and **one for holes 10–18**, used by whichever team is behind when it's called. The maximum is therefore ×4 (×8 on a sweep hole).
- A front-nine double that isn't used is **lost**. It doesn't carry over to the back nine.
- A double counts **from the hole it's called on** and for the rest of the round. On the course it must be called on the tee, before the leading team's second ball has landed. The app trusts the players on timing.
- A double tapped by mistake can be **undone, but only while still on that hole**.

### 4.6 Tee order
The **leading team tees off first** ("Blå slår ut först"). When the score is level, the order stays the same as on the previous hole. On hole 1 the app shows "Valfri ordning" (any order). *(Assumption: the rules sheet doesn't say what happens when level.)*

### 4.7 Running score
Shown as **"Blå 7 upp"**, **"Orange 3 upp"** or **"Lika"** (level).

### 4.8 Money
Optional **kr per punkt** per round. At the end, **each** player of the losing team pays **the full amount** (final margin × stake) to their paired opponent. Example: Blå wins by 21 at 5 kr gives "Spelare 3 → Spelare 1: 105 kr" and "Spelare 4 → Spelare 2: 105 kr". There's no running money account across rounds.

---

## 5. Calculation rules (exact)

Let `S` = a player's Slag for the round, `i` = hole index, `par` = hole par, `n` = strokes taken.

**Extra strokes on a hole** (`received`):
- `S ≥ 0`: `floor(S / 18) + (i ≤ S mod 18 ? 1 : 0)`. Example: 23 gives 1 on every hole plus 1 more on index 1–5.
- `S < 0` (plus handicap): with `P = −S`, received = `−(floor(P / 18) + (i > 18 − (P mod 18) ? 1 : 0))`, so strokes are given back on the easiest holes first.

**Poäng:** `max(0, 2 + par + received − n)`. A player marked **Struken** (picked up) gets 0 poäng and cannot have a birdie.

**Birdie:** `n ≤ par − 1` (real strokes).

**Contest winners** as in §4.3. **Hole value** as in §4.4, using:
- `doublingMultiplier(h)` = 2^(number of doubles called on holes ≤ h).
- `sweep` = one team won all 4 contests.

**A hole is complete** when all 4 players have strokes (or Struken) and Närmast hål is set (a player or Ingen). Incomplete holes count 0 and are shown as "ej klar".

**Running score after hole h** = sum of hole values for holes 1..h (positive = Blå ahead).

**May team T double on hole h?** Only if T is behind in the score after hole h−1 **and** no double has been called yet in h's half (1–9 or 10–18).

**Edits:** any earlier hole can be edited; everything after recalculates. Recorded doubles stay where they were (they happened on the course). If a double no longer meets the rule after an edit (the team wasn't behind, or it's a second double in the same half), it shows a **warning mark** but still counts.

**Finishing:** "Avsluta runda" becomes available when all 18 holes are complete. A round that isn't going to be finished can be **abandoned** (deleted marker). *(Assumption: no early finish with fewer than 18 holes.)*

---

## 6. Data model (Dexie database `umbriago`, version 1)

All ids are UUID strings. All synced records have `createdAt`, `updatedAt` (ISO timestamps) and `deleted: boolean`.

```ts
type Team = 'bla' | 'orange';

interface Player {            // store: players  'id, updatedAt'
  id: string;
  name: string;
  hcp?: number;               // optional, informational only in Stage 1
  lastSlagByCourse: Record<string, number>; // courseId → last Slag used (prefill)
  createdAt: string; updatedAt: string; deleted: boolean;
}

interface CourseHole { par: 3 | 4 | 5; index: number; } // index 1..18, each once

interface Course {            // store: courses  'id, updatedAt'
  id: string;
  name: string;
  holes: CourseHole[];        // exactly 18
  createdAt: string; updatedAt: string; deleted: boolean;
}

interface RoundPlayer {
  playerId: string;
  name: string;               // copy at round start
  team: Team;
  pairSlot: 1 | 2;            // Blå 1 ↔ Orange 1, Blå 2 ↔ Orange 2 (settlement)
  slag: number;               // may be negative
}

type Strokes = number | 'struken' | null;   // null = not entered yet

interface HoleEntry {
  strokes: [Strokes, Strokes, Strokes, Strokes]; // same order as Round.players
  closest: 0 | 1 | 2 | 3 | 'ingen' | null;       // index into Round.players
  doubleCalledBy: Team | null;
}

interface Round {             // store: rounds  'id, status, date, updatedAt'
  id: string;
  date: string;               // YYYY-MM-DD
  status: 'active' | 'finished';
  course: { courseId: string; name: string; holes: CourseHole[] }; // snapshot
  players: RoundPlayer[];     // exactly 4, order: Blå1, Blå2, Orange1, Orange2
  stakePerPunkt: number | null;
  holes: HoleEntry[];         // exactly 18
  currentHole: number;        // 1..18, where to resume
  finishedAt?: string;
  createdAt: string; updatedAt: string; deleted: boolean;
}

interface Meta {              // store: meta  'key'  (device-local, not in backups)
  key: string;                // e.g. 'lastBackupAt'
  value: unknown;
}
```

Notes:
- **Course snapshot:** each round keeps its own copy of par/index, so editing a course never changes old rounds.
- **Derived values** (poäng, contest winners, running score, warnings) are **calculated, never stored**. They live in a pure module (`src/game/`) with unit tests.
- **One active round per device.** If a merge import brings in a second active round, the start screen lists both under "Pågående rundor".
- **Every edit saves immediately** and bumps `updatedAt`.

### Backup format (version 1)
```json
{
  "app": "umbriago",
  "formatVersion": 1,
  "exportedAt": "2026-12-15T18:00:00Z",
  "players": [ ... ],
  "courses": [ ... ],
  "rounds": [ ... ]
}
```
- Filename: `umbriago-YYYY-MM-DD.backup.json`. Shared with `navigator.share` (files) on iPhone; download fallback on PC.
- **Merge:** per record id, the newer `updatedAt` wins (deleted markers included). The preview shows, per type, how many records are new / updated / unchanged / deleted before anything is written.
- **Replace all:** asks for confirmation, then clears the three data tables and loads the file in one transaction. This replaces the data, not the database itself.
- Import refuses files with an unknown `app` or a newer `formatVersion`. Older versions are upgraded on import.
- On successful export, `lastBackupAt` is set.

### Seed data
The first run creates the course **Kungsbacka GK** (from the rules sheet):

| Hål | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Par | 3 | 4 | 5 | 4 | 4 | 5 | 3 | 4 | 4 | 4 | 4 | 5 | 3 | 4 | 4 | 5 | 4 | 3 |
| Index | 15 | 7 | 11 | 17 | 1 | 9 | 13 | 3 | 5 | 6 | 2 | 12 | 16 | 10 | 18 | 4 | 8 | 14 |

(Par 72: 36 out, 36 in.) It's seeded once and is an ordinary course afterwards: editable and deletable.

---

## 7. Screens (Stage 1)

Swedish screen names in brackets.

1. **Install first** (Installera först): shown only in a normal Safari tab on iPhone. Step-by-step: Share → Add to Home Screen → "Open as Web App" on. No data is saved here.
2. **Start** (Hem):
   - Backup banner if the last backup is over 14 days old (or there has never been one).
   - "Fortsätt runda" card when a round is active (course, hole, score).
   - "Ny runda" button.
   - Latest finished rounds.
   - Navigation to Spelare, Banor, Historik, Regler, Säkerhetskopia.
3. **New round** (Ny runda):
   - Pick the course and the date (default today).
   - Pick 4 players (with "add new player" inline) and place them as Blå 1, Blå 2, Orange 1, Orange 2.
   - Enter Slag per player, prefilled from the last Slag used on this course.
   - Optional kr per punkt.
   - "Starta".
4. **Hole** (Hål N), the main screen:
   - Header: hole number, par, index, running score, current multiplier, who tees first.
   - Four player rows grouped by team. Each row shows the name, dots for extra strokes on this hole, and a stroke entry: starts empty, first tap = par, then − / +, plus "Struken". The row also shows poäng and a birdie marker.
   - "Närmast hål" picker: the 4 players + "Ingen".
   - "Dubbla" button, shown only when the team that's behind may double, with undo while on the hole.
   - Result panel once the hole is complete: winner of each of the 4 contests, sweep badge, hole value, new running score.
   - Previous / Next hole navigation, and a link to the scorecard.
5. **Scorecard** (Scorekort): an 18-hole table (strokes, poäng, contest winners, multiplier, running score), available during and after the round. Tapping a hole opens it for editing. Doubles with warnings are marked.
6. **Round summary** (Slutresultat):
   - Winner and margin in punkter.
   - Money settlement lines (if there's a stake).
   - "Säkerhetskopiera nu" button and "Klar".
7. **History** (Historik): a list of finished rounds (date, course, result). Opening a round shows its scorecard and summary. Rounds can be deleted (marker).
8. **Players** (Spelare): list, add, edit (name, optional HCP), delete (marker).
9. **Courses** (Banor): list, add, edit (name + 18 rows of par/index, validated: every index 1–18 used exactly once, par 3–5), delete (marker).
10. **Rules** (Regler): a short Swedish explanation of Umbriago (the 4 contests, all four, doubling, tee order, money).
11. **Backup** (Säkerhetskopia):
    - Last backup date.
    - "Exportera" (share sheet).
    - "Importera" with a choice of **Slå ihop** (merge, preview first) or **Ersätt allt** (replace all, confirm).

**Wide layout (PC, ≥ 900 px):** the hole screen and scorecard side by side; list screens in two columns; navigation as a sidebar.

---

## 8. Delivery stages

- **Stage 1:** everything in §4–§7: players, courses (Kungsbacka GK seeded), playing a round, round summary with settlement, history with scorecard, rules page, backup export/import (merge + replace), install-first screen, wide PC layout, GitHub Pages deploy.
- **Stage 2:** statistics. Punkter won per player/team over time, win counts, birdies, biggest wins, and so on (Chart.js if charts help).
- **Stage 3:** automatic Slag from HCP + course slope/course rating per tee, with manual override.

---

## 9. Test fixture: the example round from the rules sheet

The calculation module must reproduce this round in unit tests. Players: Spelare 1 (Slag 17) and Spelare 2 (Slag 7) = **Blå**; Spelare 3 (Slag 23) and Spelare 4 (Slag 4) = **Orange**. Course: Kungsbacka GK (§6). Doubles: Orange on **hole 7** and Orange on **hole 13**.

| Hål | Strokes S1, S2, S3, S4 | Närmast |
|---|---|---|
| 1 | 3, 3, 4, 3 | S2 |
| 2 | 4, 4, 5, 4 | S2 |
| 3 | 5, 5, 5, 5 | S1 |
| 4 | 7, 5, 4, 4 | S3 |
| 5 | 4, 5, 5, 4 | S2 |
| 6 | 6, 5, 6, 4 | S4 |
| 7 | 4, 4, 3, 3 | S2 |
| 8 | 6, 3, 6, 4 | S2 |
| 9 | 5, 4, 7, 4 | S2 |
| 10 | 6, 4, 7, 5 | S2 |
| 11 | 6, 4, 5, 5 | S3 |
| 12 | 5, 5, 6, 5 | S1 |
| 13 | 4, 3, 4, 2 | S4 |
| 14 | 5, 6, 4, 4 | S3 |
| 15 | 4, 6, 9, 4 | S1 |
| 16 | 6, 5, 7, 5 | S3 |
| 17 | 5, 3, 6, 4 | S1 |
| 18 | 4, 2, 5, 3 | S2 |

Expected running score after each hole, applying these rules (positive = Blå ahead):

`+3, +6, +7, +4, +4, −4, −6, 0, +6, +12, +8, +14, −18, −30, −26, −30, +2, +34` → **Blå wins by 34**.

Also expected: the hole 7 double gets a **warning**, because Orange was ahead after hole 6 under the corrected rules.

**The sheet's hand calculation differs from the rules in these places** (the app follows the rules):
- Poäng mistakes: hole 5 Spelare 4 = 3 (sheet: 2); hole 11 Spelare 4 = 2 (sheet: 1); hole 16 Spelare 2 = 3 (sheet: 2).
- Hole 6: Spelare 4 (Orange) swept, but the sheet gave the 8 punkter to Blå.
- Hole 8: Blå won 3 contests, but the sheet booked 1.
- Hole 17: Spelare 2 made a real birdie (3 on a par 4) that the sheet missed, so it's a Blå sweep (×8).
- Other text fixes: "Par 5 – 1 slag" should be 3; "Lägsta individuell poäng" should be *highest*; "sista 19 hålen" means the last 9; the hole-12 doubling note refers to the tee of hole 13.

---

## 10. Decision log

| # | Decision |
|---|---|
| Q1 | One scorekeeper, one phone, enters all four players during the round. |
| Q2 | Umbriago only: exactly 4 players, 2 vs 2, 18 holes. |
| Q3 | App text in Swedish; planning documents in English. |
| Q4 | Närmast hål: par 3/4/5 → 1/2/3 strokes; pick a player or "Ingen" (no punkt). |
| Q5 | Birdie on real strokes, detected automatically; eagle = birdie; both teams → cancels; max 1 punkt per team. |
| Q6 | Doubling: only the team behind, none when level; one double per half (1–9, 10–18) whoever calls it; unused front double is lost; counts from the hole it's called on. |
| Q7 | Slag typed in per player per round; last Slag per course remembered as a suggestion. Auto-calculation is Stage 3. |
| Q8 | Saved courses entered by hand; Kungsbacka GK seeded. |
| Q9 | Saved player list; teams Blå / Orange chosen per round, fixed for the round. |
| Q10 | Optional kr per punkt per round; settlement at the end; no money account across rounds. |
| Q11 | Finished rounds saved with a scorecard view; statistics in Stage 2. |
| Q12 | Rules sheet moved out of the repo to `Documents\golf_app_source\`. |
| Q13 | Stroke entry: empty → first tap = par → − / +; "Struken" = 0 poäng. |
| Q14 | One screen per hole; result shown as soon as the hole is complete; tee order shown. |
| Q15 | Earlier holes editable; doubles stay put; warning if one no longer fits the rule. |
| Q16 | A double can be undone only while still on that hole. |
| Q17 | Rounds always go from hole 1 to 18. |
| Q18 | Negative Slag (plus handicap) supported. |
| Q19 | Instant autosave; resume where you left off; one active round; abandon = deleted marker. |
| Q20 | Rounds keep a snapshot of the course's par/index. |
| Q21 | **No** keep-awake; the phone locks normally. |
| Q22 | Rules page in Swedish. |
| Q23 | Repo `golf_app` (`/golf_app/`); home-screen name "Umbriago". |
| Q24 | Backup banner after 14 days; "Säkerhetskopiera nu" on the round summary. |
| Q25 | Stage 1 core, Stage 2 statistics, Stage 3 automatic Slag. |
| Q26 | Settlement: each losing player pays the full margin × stake to their paired opponent. |

**Assumptions to confirm** (not covered by the rules sheet):
- Tee order when level: same as the previous hole; "Valfri ordning" on hole 1 (§4.6).
- A round can only be finished after all 18 holes; otherwise it's abandoned (§5).

---

## 11. Visual design

Chosen direction: **C · Fairway** (from `design/mockups.html`, which stays in the repo as the visual reference). The idea: each hole gets a deep-green "fairway" header with faint mown stripes and a huge hole number, and the controls sit on a sheet that overlaps it. Everything else is calm and minimal: one green accent, the two team colours, lots of space, no decoration beyond the stripes and a small flag mark.

### 11.1 Colour tokens

CSS custom properties on `:root`, switched by `prefers-color-scheme` (the app follows the phone's light/dark setting; no in-app toggle in Stage 1).

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#EDF2EE` | `#080D0A` | Page background (light grey-green / near-black green) |
| `--surface` | `#FFFFFF` | `#131A16` | Cards, lists, player rows, result panel |
| `--surface2` | `#EEF3EF` | `#1B241F` | Stepper, segmented control, inputs, scorecard subtotal rows |
| `--text` | `#0C1911` | `#E9F2EC` | Main text |
| `--text2` | `#56665C` | `#98A89F` | Secondary text, labels |
| `--text3` | `#98A69D` | `#5D6B63` | Chevrons, faint hints, empty dots |
| `--sep` | `rgba(12,40,24,.10)` | `rgba(255,255,255,.08)` | Hairline separators and outlines |
| `--accent` | `#0E6A3E` | `#40CC84` | Everything you can tap, birdie ring, "Alla fyra" badge |
| `--accent-soft` | `rgba(14,106,62,.10)` | `rgba(64,204,132,.14)` | Secondary button fill, icon wells |
| `--on-accent` | `#FFFFFF` | `#04160C` | Text on accent fills |
| `--blue` | `#1B6BDB` | `#5CA3FF` | Team Blå |
| `--blue-soft` | `rgba(27,107,219,.10)` | `rgba(92,163,255,.15)` | Blå pills |
| `--orange` | `#E5701C` | `#FF9A4C` | Team Orange, the Dubbla button |
| `--orange-soft` | `rgba(229,112,28,.12)` | `rgba(255,154,76,.15)` | Orange pills, Dubbla button fill |
| `--warn` | `#B7791F` | `#F2B84B` | Backup banner icon, double-warning mark ⚠ |
| `--warn-soft` | `#FBF1DC` | `rgba(242,184,75,.12)` | Backup banner fill |
| `--hero` / `--hero-2` | `#0F5A37` / `#12663F` | `#0C3322` / `#0E3A27` | The two mown-stripe greens of the header |
| `--hero-text` | `#FFFFFF` | `#E9F2EC` | Text on the header |
| `--hero-text2` | `rgba(255,255,255,.72)` | `rgba(233,242,236,.66)` | Secondary text on the header |
| `--hero-chip` | `rgba(255,255,255,.14)` | `rgba(255,255,255,.09)` | Chips on the header (score, ×, tee order) |
| `--bar` | `rgba(237,242,238,.80)` | `rgba(8,13,10,.76)` | Translucent bottom toolbar and status-bar area |

Rules: the team colours appear **only** for team identity (team headings, a small dot before names, pills, scorecard numbers); the accent green appears only on interactive things. Blå leading → blue, Orange leading → orange, Lika → neutral grey.

### 11.2 Typography

- **System font only** (no web fonts, works offline): `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`. Display text uses `"SF Pro Rounded", "SF Pro Display", "Segoe UI Variable Display"` first.
- All numbers use `font-variant-numeric: tabular-nums` so columns line up.
- Size scale (px, iPhone): hole number 96 / weight 800 / tracking −0.04em / line-height 0.86 · screen title on the header 40 / 800 / −0.03em · winner on Slutresultat 56 / 800 / −0.035em · result values 22 / 700 · player name 17 / 600 · body 16 · secondary 13–15 · labels 12–13 uppercase with +0.04–0.12em tracking · fine print 11–12.
- Big text gets negative tracking and tight leading; small labels get positive tracking. Emphasis comes from weight, not extra size.
- Spacing and type in `rem` in the real build, so the iPhone text-size setting scales the layout.

### 11.3 Layout and spacing

- 4 px grid. Screen side margin **16 px**; section gap **24 px**; gap between the two team groups 12 px.
- Corner radii: cards / lists / player-row groups **18 px**, the overlapping sheet **26 px** (top corners), buttons and the Dubbla button **26 px** (pill), stepper / segmented control **22 px**, chips 15 px, icon wells round.
- Touch targets at least **44 × 44 px**. Player rows ≈ 62 px high; primary buttons 52 px.
- Respect the iPhone safe areas (`env(safe-area-inset-*)`): the header runs up under the status bar; the bottom toolbar pads for the home indicator.
- Light-mode cards get a very soft shadow (`0 1px 2px rgba(0,0,0,.04), 0 6px 20px -10px rgba(10,40,25,.18)`); dark mode uses no shadow, only the lighter surface colour.

### 11.4 Components

- **Fairway header** (Hem, Hål, Slutresultat): vertical stripes alternating `--hero` / `--hero-2` every 46 px, a faint dark gradient at the top for status-bar legibility, and a small white flag mark. On Hål it shows: nav row (‹ Hem · course name · Scorekort), "HÅL" label, the big hole number, "Par 3 / Index 16" on the right, and three chips: running score before the hole (team dot + "Blå 14 upp"), multiplier ("×4"), tee order (flag + "Blå slår ut först" / "Valfri ordning").
- **Sheet:** the content below the header sits on a `--bg` sheet that overlaps the header by 26 px with rounded top corners.
- **Player row** (grouped under team headings "● BLÅ" / "● ORANGE" with the team's poäng total on the right): name (17/600) followed by one small dot per extra stroke on this hole, a line under it with "+1 slag" and/or a green **Birdie** tag; then poäng (big number + "POÄNG" label); then the **stepper**; then a small outlined **Stryk** button (filled when active; the stepper then shows "STRUKEN").
- **Stepper:** empty state is an outlined pill labelled "Par 3" (first tap = par); then − value +. A birdie value gets a thin accent ring around the number, like a circled score on a paper card.
- **Närmast hål:** segmented control with the four names (each with a team dot) and "Ingen"; tapping the selected one clears it. A hint under it: "Bara bollar som nått green på 1 slag (par 3)."
- **Dubbla:** only when allowed, a full-width orange-tinted pill "Orange dubblar ×2 → ×4". Once called it becomes a card: big "×4", "Orange har dubblat / Gäller från hål 13 och resten av rundan", and "Ångra" (only while on that hole).
- **Result panel:** card titled "RESULTAT HÅL 13" with the green "ALLA FYRA · DUBBELT" badge on a sweep; one row per contest (name, detail such as "David · 3 p" or "4–5", and a team pill or a grey "Ingen" pill); footer with "Hålets värde" (e.g. "Orange +32", with the maths "4 punkter × 4 × 2" under it) and "Ny ställning". Before the hole is complete: a quiet placeholder card.
- **Bottom toolbar** (translucent, blurred): "‹ Hål 12 · 13 av 18 · Hål 14 ›" on Hål; the main action ("Starta runda") on Ny runda.
- **Hem:** header with date and "Umbriago" and a frosted "Pågående runda" card (course · hole, score chip, ×-chip, white "Fortsätt runda" button); below on the sheet: "+ Ny runda", the backup banner, "Senaste rundor" list with result pills, and a 2-column grid of tiles for Spelare, Banor, Historik, Regler, Säkerhetskopia.
- **Scorekort:** compact table: Hål · Par · the four players (header in team colours; strokes with poäng as a small number beside them, birdies circled) · "Vinst" (four tiny dots in contest order individuell · lag · närmast · birdie, filled blue/orange, hollow = nobody) · × (orange on the hole where a double was called, ⚠ if it breaks the rule after an edit) · Ställning (number coloured by the leading team, "Lika" when level). UT / IN / TOT subtotal rows. A legend under the table.
- **Slutresultat:** header with course · date, "Blå vinner", "med 34 punkter", the winners' names; then the "Uppgörelse · 5 kr per punkt" list ("Cilla → Anna 170 kr"), a line explaining the sum, "Visa scorekort", "Säkerhetskopiera nu" (secondary) and "Klar" (primary).
- **Wide layout (≥ 900 px):** sidebar navigation (230 px, `--surface2`), the hole screen as a 430 px column (header included), and the scorecard filling the rest.

### 11.5 Motion and feedback

- Press feedback **on touch-down**: buttons scale to 0.96 in ~90 ms ease-out. No tap delay.
- Value changes (stroke, poäng, running score) update instantly; no animation that delays reading a number.
- Screen and sheet transitions use **critically damped springs** (no bounce; response ≈ 0.3–0.4 s). Moving between holes slides horizontally in the direction of travel (next = from the right, previous = from the left), and back the same way.
- The result panel appears with a short fade + 8 px rise when the hole becomes complete; the "Alla fyra" badge may get one gentle scale-in. Nothing loops.
- `prefers-reduced-motion`: slides become short cross-fades. `prefers-reduced-transparency`: toolbar and frosted card become solid. `prefers-contrast: more`: solid surfaces with visible borders.
- Optional light haptic (where the platform allows) only on meaningful moments: hole complete, double called.
