# Video Game Data Browser — CSCI 130

A small full-stack data browser for a collection of video games. It grows
across the course's stages: a single-item form browser (vanilla JS), AJAX +
JSON loading, a PHP CRUD API with image upload, a MySQL migration, and a
predefined database-query interface. No front-end framework is used — the UI
is plain HTML/CSS/JavaScript; the only Node dependency is Playwright, used for
the end-to-end tests.

## Architecture

```
public/              <- web document root (the ONLY app entry point)
  index.html         <- single-page UI: browser, sort, table, query panel
  css/style.css
  js/                <- Game model, Api (XHR), Collection, UI, Queries, App
  api/
    games.php        <- CRUD endpoint (multipart; optional image upload)
    queries.php      <- 7 allowlisted, parameterized read-only queries
  data/games.json    <- original seed, still served for the Stage 2 demo
  img/covers/        <- seed cover images
  img/uploads/       <- user-uploaded covers (gitignored)
backend/
  config/            <- app bootstrap, PDO factory, config.local.php (gitignored)
  models/Game.php    <- PHP item class, mirrors js/models/Game.js
  repositories/      <- GameRepository (MySQL, live) + JsonGameRepository (Stage 3)
  services/ImageService.php  <- safe, content-validated image uploads
  utils/             <- JSON response + input validation helpers
database/
  schema.sql         <- committed DDL for the games table
  migrate.php        <- idempotent JSON -> MySQL import (preserves seed ids)
  seed.json          <- the 10 original games
tests/
  logic.test.js      <- DOM-free Node tests for the model/collection logic
  e2e/browser.spec.js<- Playwright end-to-end tests (real Chromium)
docs/REQUIREMENTS.md <- requirement-by-requirement compliance checklist
```

**Persistence is swapped in one place:** `backend/config/app.php`
`make_game_repository()` returns the MySQL `GameRepository`; no endpoint hard-
codes the backend. Every SQL statement is a PDO prepared statement with bound
parameters (emulated prepares off).

## Requirements

- PHP 8.x with `pdo_mysql`, `gd`, and `fileinfo` extensions
- MySQL 8.x running locally
- Node 18+ (only for running the tests)

## Setup

### 1. Provision the database (one-time, needs the MySQL root password)

The app's own credentials live in two **gitignored** local files, so they are
never committed. Create them from the committed templates and choose one
password to use in both:

```bash
# a) App config (used by PHP at runtime)
cp backend/config/config.local.example.php backend/config/config.local.php
#    then edit it and replace 'your-password-here' with a strong password

# b) Provisioning script (creates the DB, least-privilege user, and table)
cp database/provision.example.sql database/provision.local.sql
#    then edit it and set the SAME password in both 'your-password-here' spots
```

Run the provisioning script as a privileged user — you type the root password
directly into your own terminal (it is never stored):

```bash
mysql -u root -p < database/provision.local.sql
```

This is non-destructive (`IF NOT EXISTS` throughout): it creates the `gamesapp`
database, the `'gamesapp'@'localhost'` user (granted only
`SELECT, INSERT, UPDATE, DELETE` — no DDL), and the `games` table.

> The committed `database/schema.sql` holds the standalone table definition if
> you prefer to create the schema separately.

### 2. Import the seed data

```bash
php database/migrate.php        # inserts the 10 games; safe to re-run (idempotent)
```

### 3. Run the application

```bash
php -S 127.0.0.1:8099 -t public
```

Then open <http://127.0.0.1:8099/> — the UI loads the collection over XHR from
`api/games.php` (MySQL), supports navigation / index search / client-side
sorting, create / edit / delete with optional cover-image upload, and a
Database Queries panel that runs the 7 predefined queries into a separate
results table.

## Testing

```bash
npm install                 # first time only (installs Playwright)
npx playwright install chromium

node tests/logic.test.js    # 31 logic assertions (no browser)
npm run test:e2e            # 9 Playwright end-to-end tests in Chromium
```

The Playwright tests start the PHP server themselves and drive a real browser
independently of any extension. Mutating tests use `E2E_`-prefixed sentinel
rows and delete them afterwards, so your real collection is never modified.

## Security notes

- Credentials live only in gitignored local files, outside the document root.
- The app user has no DDL privileges (least privilege).
- Uploads are validated by real image content (`getimagesize` + `finfo`), not
  by filename; the server assigns a random name and a safe extension, so a
  disguised `.php` upload can neither be stored nor executed.
- All user input is validated server-side; all SQL uses bound parameters.

## Known limitations

- MySQL root provisioning is the one manual step (by design — the root
  password is never entered into automated tooling).
- The optional Week 12 grayscale-matrix exercise is not implemented.
- The dev server is PHP's built-in single-threaded server (local use only).
