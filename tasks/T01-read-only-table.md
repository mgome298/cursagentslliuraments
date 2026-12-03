# T01 · Read-only table served from disk

Depends on: —

## Goal

The teacher starts the server with `npm start`, opens `http://localhost:3000` and sees the complete grid of students × practices: one row per student, one column per practice, and every cell showing whether that delivery is on time, late or pending, computed from the hand-written `data/lliuraments.json`. Nothing is editable yet.

## Context

The repository has no application code yet. This task creates the skeleton everything later tasks build on:

- `server.js` (repo root) exporting `createServer(dataFile)`; it listens on `process.env.PORT || 3000` with `data/lliuraments.json` only when run directly.
- `webs/index.html`, `webs/styles.css`, `webs/main.js` (DOM code) and `webs/lliuraments.js` (pure logic, imported by both `main.js` and `server.js`).
- `tests/lliuraments.test.mjs` and `tests/api.test.mjs`.

Data model (see PLAN.md): `practices` `{ id, title, dueDate }`, `students` `{ id, name, group }`, `deliveries` `{ studentId, practiceId, date }`. Status is derived, never stored: no delivery → `pending`; `date <= dueDate` → `on-time`; `date > dueDate` → `late`. The server reads `data/lliuraments.json` on every request and keeps no copy in memory.

## Do not

- No editing of any kind: the date picker and marking cells belong to T02, locked cells and undo to T03.
- No routes besides `GET /api/data`; no static file may be served from outside `webs/`.
- No npm dependencies, no build step, no framework: Node built-ins and browser APIs only.
- Do not touch PLAN.md or the task files in `tasks/` (owned by the orchestrator).
- Tests must not modify `data/lliuraments.json`: they run against a temporary copy.

## Acceptance criteria

1. **Server.** `server.js` exports `createServer(dataFile)` returning an `http.Server` that is not listening; run directly it listens on `process.env.PORT || 3000` with `data/lliuraments.json`. `GET /api/data` returns `200` with the whole document as JSON, `{"practices": [...], "students": [...], "deliveries": [...]}`, read from the data file on every request (no in-memory copy). `GET /` and `/styles.css`, `/main.js`, `/lliuraments.js` serve the matching files from `webs/` with the right `Content-Type`. A path that is not a file inside `webs/` and is not `/api/data` (for example `GET /api/nothing` or `GET /../package.json`) returns `404` with the JSON body `{"error": "message"}` and changes nothing.
2. **Logic.** `webs/lliuraments.js` exports the pure functions `statusFor(delivery, practice)` → `"on-time" | "late" | "pending"` (no delivery → `"pending"`; `date <= dueDate` → `"on-time"`, including the due date itself; `date > dueDate` → `"late"`); `studentSummary(deliveries, practices)` → `{ submitted, late, pending }` counts over that student's deliveries (`submitted` = on-time + late); `practiceSummary(deliveries, practice, today)` → `{ percent, daysRemaining }`, where `percent` is the delivered percentage (0–100, one decimal) and `daysRemaining` is `dueDate − today` in days (negative = overdue, 0 = due today); and `formatDate(isoDate)` → `DD/MM/YYYY` (`"2026-02-20"` → `"20/02/2026"`). No DOM or `fetch` code in this file.
3. **Page.** `webs/index.html` shows, from `GET /api/data` fetched with `cache: "no-store"` and nothing hardcoded: an `h1` `"Lliuraments"`; one `h2` `"Avaluació contínua"`; one `h2` `"<practice title> — <DD/MM/YYYY>"` per practice; one `h2` `"Resum"`; one `h2` `"Gestió"`. The table has one row per student (name in a `th scope="row"`, group beside it) and one column per practice: each cell shows exactly `Lliurat`, `Tard` or `Pendent`, plus the delivery date as `DD/MM/YYYY` when delivered. The Resum section lists each student as `Entregats: N · Tardans: N · Pendents: N` and each practice with its delivered percentage and `Falten N dies` / `Avui és el lliurament` / `Fora de termini`. Nothing is clickable or editable: no input, button, link or form anywhere on the page.
4. **Tests.** `npm test` passes. `tests/lliuraments.test.mjs` covers `statusFor` (pending; on-time on the due date itself; late the day after), `studentSummary` (correct submitted/late/pending counts), `practiceSummary` (percentage, negative and zero `daysRemaining`) and `formatDate` (`"2026-02-20"` → `"20/02/2026"`). `tests/api.test.mjs` starts `createServer` on port 0 with a temporary copy of the data and checks `GET /api/data` returns the whole document, an unknown `/api/*` path returns `404` with `{"error": "…"}`, and `GET /../package.json` returns `404`.

## Tests

- `tests/lliuraments.test.mjs` — pure logic: `statusFor`, `studentSummary`, `practiceSummary`, `formatDate`.
- `tests/api.test.mjs` — `GET /api/data` (full document, read per request), `404` with `{"error": "…"}` for unknown `/api/*` paths and for path-traversal attempts, correct `Content-Type` for static files.
