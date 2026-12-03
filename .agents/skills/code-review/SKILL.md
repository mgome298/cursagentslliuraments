---
name: code-review
description: Checklist for reviewing changes in this app (HTML, CSS, browser JavaScript and a dependency-free Node server). Use it when reviewing a task's changed files, before a task can be marked done.
---

# Code review — this project

The app is a single page (`webs/index.html` + `webs/styles.css` + `webs/main.js` + `webs/lliuraments.js`) served by a thin Node HTTP server (`server.js`). The pure logic lives in `webs/lliuraments.js`, imported by both the page and the server. There are no npm dependencies and no build step. Review every task's changed files with the checks below, **in this order**. A failure in an earlier check does not excuse skipping the later ones, but report each failure with file and line.

## 1. Acceptance criteria of the current task

- Re-read the task file in `tasks/` and check every acceptance criterion against the code as written, not as intended.
- A feature is not complete until it is visible on the page, not only in the tests.
- Anything the task does not ask for is scope creep: flag it.

## 2. Existing functionality

- Confirm the change does not break features that already worked: existing API routes, derived statuses (Lliurat / Tard / Pendent), cascade deletes, locked deliveries, undo.
- Run `npm test` and read the whole output. A failing test — new or pre-existing — blocks the task.

## 3. Data flows only through the API

- The page gets and saves data **only** through the server's `/api` routes (`fetch`). `GET /api/data` must use `cache: "no-store"`.
- No student, practice or delivery data may be hardcoded in `main.js`, `lliuraments.js` or `index.html`.
- After every change the page re-renders with the data the server returns, without a reload; if the server is down or returns an error, the page shows a visible message instead of going blank.

## 4. Server validation and routing

- The data file is read on every request and saved on every change — first to a temporary file, then renamed — with no copy kept in memory.
- Every route validates its input before writing: missing or blank names, malformed dates, unknown ids, already-locked deliveries, malformed JSON bodies.
- Responses use the right codes: `200` with the full updated data after every successful write; `400` for invalid data or malformed JSON; `404` for an unknown id or unknown `/api/*` path; `409` for a locked delivery. Errors return `{ "error": "message" }` and change nothing.
- Request bodies over 100 kB are rejected.
- Static file serving must resolve every requested path inside `webs/` and reject traversal attempts (`..`, encoded slashes). Serving any file outside `webs/` is a critical failure.

## 5. Safe DOM writes

- Text that comes from data (names, titles, dates, messages built from them) is inserted with `textContent` (or `createElement` + `textContent`), never with `innerHTML` or template strings interpolated into `innerHTML`.
- User-facing page text is in Catalan; delivery statuses always read *Lliurat*, *Tard* or *Pendent*. Dates display as `DD/MM/YYYY` (the JSON keeps `YYYY-MM-DD`).

## 6. Design system compliance

- Check the page against the `project-design` skill: structure, styles, tables, badges, density, controls, accessibility and mobile rules.

## 7. Simplicity and legibility

- Code is simple and readable: small functions, no dead code, no commented-out blocks, no leftover `console.log`.
- Prefer small, targeted fixes over large refactors. If a bigger refactor would be tempting, say so as an out-of-scope note; do not block the task on it.

## Verdict

End the review with a clear verdict — done or not done — listing each failed check with file and line so the programmer can fix it precisely. Include the full `npm test` output in the report: a task is done only if the tests pass.
