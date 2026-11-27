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

**Environment:** PHP 8.5.11 (PDO, pdo_mysql, GD, fileinfo present), MySQL 9.3.0
running. Git identity: `Ashton Vang <ashtonvang100@gmail.com>`.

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
| PHP class matching the JS item class | ⬜ | `backend/models/Game.php` | — |
| JSON-backed edit / insert / delete | ⬜ | `backend/repositories/JsonGameRepository.php` | — |
| PHP scripts for CRUD | ⬜ | `public/api/games.php` | — |
| Image uploading | ⬜ | `public/api/upload.php`, `backend/services/ImageService.php` | — |
| Safe JSON read/validate/write (no corruption) | ⬜ | repository | — |

## Stage 4 — Week 13: MySQL migration

| Requirement | Status | Files | Verification |
|---|---|---|---|
| PDO + prepared statements | ⬜ | `backend/config/database.php`, repo | — |
| Credentials outside repo & document root | ⬜ | `backend/config/config.local.php` (gitignored) | — |
| `schema.sql` committed | ⬜ | `database/schema.sql` | — |
| Migration importing JSON → MySQL (idempotent) | ⬜ | `database/migrate.php` | — |
| All CRUD uses MySQL exclusively | ⬜ | `backend/repositories/GameRepository.php` | — |

## Stage 5 — Week 14: Database query interface

| Requirement | Status | Files | Verification |
|---|---|---|---|
| Predefined SQL queries (allowlisted) | ⬜ | `public/api/queries.php` | — |
| Results in a separate table on the same page | ⬜ | `index.html`, `ui.js` | — |
| Parameterized queries + validated inputs | ⬜ | queries endpoint | — |
| Empty / loading / error / count states | ⬜ | frontend | — |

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
