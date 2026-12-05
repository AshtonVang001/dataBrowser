# Requirements Audit & Compliance Checklist

**Project:** Video Game Data Browser — CSCI 130
**Collection theme:** Video games (preserved from the original `data/games.json`).
**Audit date:** 2026-11-26

This document maps every assignment requirement to its implementation status,
the relevant source files, how it is verified, and any limitations. It is a
living document and is updated as each stage is completed.

Status legend: ✅ done & verified · 🟡 in progress · ⬜ not started.

---

## Phase 0 — Audit findings (as found)

The repository already contained a **table-based** browser:

- `index.html`, `css/style.css`, `js/script.js` — AJAX (XHR) GET of
  `data/games.json`, index search, client-side sort + ascending/descending
  toggle, rendered as one big HTML table.
- `data/games.json` — 10 video games with `id, title, genre, releaseYear,
  rating, platform`.
- `exampleCode/` — professor reference files (upload + grayscale matrix).
- `backend/`, `frontend/` — empty. `README.md` — empty.

**Problems identified**

1. `.gitignore` tried to ignore `.exampleCode` (leading dot) so the real
   `exampleCode/` folder was never ignored. **Fixed.**
2. No single-item **form browser**: missing GoFirst/Prev/Next/GoLast, position
   indicator, per-item form, and image display (all Stage 1 requirements).
3. Item model was missing a **Boolean** and an **image** property (required).
4. No backend at all: no PHP item class, JSON CRUD, image upload, MySQL, or
   query interface (Stages 3–5).
5. No `public/` document root — DB config/credentials would be web-exposed.

**Environment:** PHP 8.5.11 (PDO, pdo_mysql, GD, fileinfo present), MySQL 8.4
(Homebrew `mysql@8.4`) running. Git identity:
`Ashton Vang <ashtonvang100@gmail.com>`.

---

## Stage 1 — Basic Data Browser

| Requirement | Status | Files | Verification |
|---|---|---|---|
| JS class for the collection item | ✅ | `public/js/models/Game.js` | `tests/logic.test.js` |
| Array of class instances | ✅ | `public/js/collection.js` | logic tests |
| Form displaying/editing one item | ✅ | `public/index.html`, `public/js/ui.js` | browser |
| GoFirst / Previous / Next / GoLast | ✅ | `collection.js`, `app.js` | logic tests |
| Search textbox + Search button (index) | ✅ | `index.html`, `app.js` | logic tests |
| Position indicator (e.g. 5/10) | ✅ | `ui.js` `renderCurrent` | browser |
| Display selected item's image | ✅ | `ui.js` `setImage` | browser |
| Model: 2 strings/1 number/1 bool/1 category/1 image | ✅ | `Game.js`, `seed.json` | — |
| Boundary handling (empty/single/first/last/invalid search) | ✅ | `collection.js` | logic tests |
| One-based UI positions, zero-based indices | ✅ | `collection.js`, `ui.js` | logic tests |

Item model fields: `title` (string), `platform` (string), `genre` (category),
`releaseYear` (int), `rating` (float), `multiplayer` (boolean), `image` (path).

## Stage 2 — Week 9: AJAX and JSON

| Requirement | Status | Files | Verification |
|---|---|---|---|
| Original collection stored as JSON file | ✅ | `public/data/games.json` | — |
| Retrieve JSON via XMLHttpRequest GET | ✅ | `public/js/api.js` `getSeedJson` | network tab |
| Present retrieved data on client | ✅ | `ui.js` | browser |
| Client-side index search | ✅ | `collection.js` `goToPosition` | logic tests |
| Client-side sorting | ✅ | `collection.js` `sort` | logic tests |
| Select element to choose sort property | ✅ | `index.html` `#sort-select` | browser |
| Toggle ascending/descending button | ✅ | `app.js` | browser |
| JSON objects → class instances | ✅ | `app.js` `loadCollection` | logic tests |
| Loading / success / empty / error states | ✅ | `app.js`, `ui.js` | browser |
| Type-aware sort (string/number/bool/category) | ✅ | `collection.js` `_compare` | logic tests |
| No unnecessary server requests for search/sort | ✅ | all client-side | code review |

## Stage 3 — Week 11: PHP + file manipulation

| Requirement | Status | Files | Verification |
|---|---|---|---|
| PHP class matching the JS item class | ✅ | `backend/models/Game.php` | PHP lint; CRUD round-trip |
| JSON-backed edit / insert / delete | ✅ | `backend/repositories/JsonGameRepository.php` | preserved as Stage 3 checkpoint |
| PHP scripts for CRUD | ✅ | `public/api/games.php` | curl CRUD lifecycle |
| Image uploading | ✅ | `public/api/games.php`, `backend/services/ImageService.php` | upload + Playwright |
| Safe JSON read/validate/write (no corruption) | ✅ | repository (flock read-modify-write) | code review |

## Stage 4 — Week 13: MySQL migration

| Requirement | Status | Files | Verification |
|---|---|---|---|
| PDO + prepared statements | ✅ | `backend/config/database.php`, `GameRepository.php` | emulated prepares off; curl CRUD |
| Credentials outside repo & document root | ✅ | `backend/config/config.local.php` (gitignored) | `git check-ignore` passes |
| `schema.sql` committed | ✅ | `database/schema.sql` | committed |
| Migration importing JSON → MySQL (idempotent) | ✅ | `database/migrate.php` | 10 inserted; rerun skips 10 |
| All CRUD uses MySQL exclusively | ✅ | `backend/config/app.php` → `GameRepository.php` | curl + Playwright + restart |

## Stage 5 — Week 14: Database query interface

| Requirement | Status | Files | Verification |
|---|---|---|---|
| Predefined SQL queries (allowlisted) | ✅ | `public/api/queries.php` | 7 queries via curl + Playwright |
| Results in a separate table on the same page | ✅ | `public/index.html` `#query-table`, `queries.js` | Playwright |
| Parameterized queries + validated inputs | ✅ | queries endpoint | bad-input returns HTTP 400 |
| Empty / loading / error / count states | ✅ | `public/js/queries.js` | Playwright empty + error states |

Seven queries: `all`, `by_genre`, `multiplayer`, `rating_above`, `year_range`,
`count_by_genre`, `avg_rating_by_genre`.

## Optional — Image grayscale matrix (Week 12 example)

| Requirement | Status | Files | Verification |
|---|---|---|---|
| GD grayscale → N×N binary matrix (threshold 128) | ⬜ | `public/api/image-process.php` | — |

---

## How to demonstrate earlier (JSON) stages in the final (MySQL) app

- **Stage 2 direct JSON GET** is preserved as `Api.getSeedJson()` and the
  static file `public/data/games.json`, and in the git commit that introduced
  the AJAX browser. It can be demonstrated at any time by loading that URL.
- **Stage 3 JSON CRUD** is preserved via its git commit and the
  `JsonGameRepository` class, which can be re-enabled for a demo without
  touching the MySQL data.

---

## Stages 4 & 5 completion — verification results (2026-12-05)

**Database provisioning.** MySQL root access is password-protected (no
passwordless/socket login), so privileged provisioning was done by the user
running a reviewed, non-destructive script (`database/provision.local.sql`,
gitignored because it carries the generated app password) via
`mysql -u root -p`. It created the `gamesapp` database (`IF NOT EXISTS`,
preserving any existing data), a dedicated least-privilege user
`'gamesapp'@'localhost'` granted only `SELECT, INSERT, UPDATE, DELETE` on
`gamesapp.*` (verified via `SHOW GRANTS` — no DDL), and the `games` table.

**Migration.** `php database/migrate.php` imported the 10 seed games
preserving their ids; a second run reported `inserted: 0, skipped: 10`
(idempotent).

**API verification (curl against the PHP server).**
- CRUD lifecycle: create → read → update → delete, all persisted in MySQL.
- All 7 queries returned correct rows/labels; a double-quote interpolation
  bug in the `year_range` label (en dash absorbed into `$from`) was found and
  fixed.
- Image upload stored + served (HTTP 200); replacement removed the old file;
  delete removed the managed image; a disguised `.php` upload was rejected by
  content inspection.
- Error states returned correct HTTP codes (400/404/422).
- Persistence confirmed across a full PHP-server restart.

**Automated tests.**
- `node tests/logic.test.js` — 31/31 pass (DOM-free model/collection logic).
- `npx playwright test` — 9/9 pass in Chromium (independent of any browser
  extension), covering load, navigation, position indicator, index search,
  client-side sorting (asserting zero server requests), insert/edit/delete,
  image upload, all 7 queries in the separate results table, and empty/error
  states. Mutating tests use `E2E_` sentinel rows and self-clean; the real
  collection ends at exactly 10 rows with no orphaned uploads.

**Repository cleanup.** The superseded, never-committed root-level Stage-1
browser (`index.html`, `css/`, `js/script.js`, `data/games.json`) and the
empty `frontend/` directory were removed after verifying they held no unique
data or images (`data/games.json` was a strict field-subset of
`public/data/games.json`). `public/index.html` is now the single entry point.

The optional Week 12 grayscale matrix remains out of scope (not required).
