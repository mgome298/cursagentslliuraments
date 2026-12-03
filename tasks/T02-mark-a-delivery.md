# T02 · Mark a delivery

Depends on: T01

## Goal

The teacher clicks an empty (pending) cell, picks the delivery date in a date picker, confirms, and the cell immediately shows Lliurat (green) or Tard (amber) with the date, while the per-student and per-practice totals update on the spot — without a page reload.

## Context

T01 delivered the read-only grid: `createServer(dataFile)` in `server.js`, `GET /api/data`, and the page that renders students × practices from the API. This task adds the one write operation the grid needs: marking a delivery through the API and re-rendering from the server's response.

Data model (see PLAN.md): a delivery is `{ studentId, practiceId, date }`, keyed by the unique pair `(studentId, practiceId)`; status stays derived from `date` vs `dueDate` (`date <= dueDate` → on-time). The server reads the data file on every request and saves it on every change (temp file, then rename), keeping no in-memory copy.

## Do not

- No locking and no undo of an already-marked delivery: that is T03 (this task only rejects a second write to the same pair).
- No adding, renaming or deleting students or practices: that is T04 and T05.
- No npm dependencies, no build step, no framework.
- Do not touch PLAN.md or the task files in `tasks/` (owned by the orchestrator).
- Tests must not modify `data/lliuraments.json`: they run against a temporary copy.

## Acceptance criteria

1. **Server.** `PUT /api/deliveries/:studentId/:practiceId` with JSON body `{"date": "YYYY-MM-DD"}` marks a delivery: when the pair exists and is not marked yet, it saves the entry and answers `200` with the full updated document `{"practices": [...], "students": [...], "deliveries": [...]}`. A malformed JSON body, a `date` that is not a valid `YYYY-MM-DD` date, or a missing `date` answers `400` with `{"error": "message"}`; an unknown `studentId` or `practiceId` answers `404` with `{"error": "message"}`; a pair that already has a delivery answers `409` with `{"error": "message"}`. Every error response changes nothing in `data/lliuraments.json`.
2. **Logic.** `webs/lliuraments.js` exports `markDelivery(data, studentId, practiceId, date)` → `{ ok: true, data }` with a new document (the old one is not mutated) when the pair exists and is unmarked, and `{ ok: false, status, error }` with `status` `404` for an unknown student or practice and `409` for an already-marked pair; `statusFor(delivery, practice)` from T01 keeps returning `"on-time" | "late" | "pending"` and is used to colour the cell.
3. **Page.** Clicking a pending cell replaces it, without a reload, with a date input labelled `"Data de lliurament"`, a button `"Desa"` and a button `"Cancel·la"`; `"Cancel·la"` returns the cell to its previous state. Submitting calls `PUT /api/deliveries/<studentId>/<practiceId>` and the page re-renders from the JSON response: the cell shows exactly `Lliurat` or `Tard` plus the date as `DD/MM/YYYY`, and the student's `Entregats: N · Tardans: N · Pendents: N` and the practice's delivered percentage and `Falten N dies` / `Avui és el lliurament` / `Fora de termini` update on the spot. On `400`, `404` or `409`, or when the server does not answer, the page shows a visible message in the `"Error: <message>"` format and the cell keeps its previous state.
4. **Tests.** `npm test` passes. `tests/lliuraments.test.mjs` covers `markDelivery`: a valid date on an unmarked pair returns `ok: true` and a new document that leaves the input document unchanged; an already-marked pair returns `{ ok: false, status: 409 }`; an unknown student or practice returns `{ ok: false, status: 404 }`. `tests/api.test.mjs` starts `createServer` on port 0 with a temporary copy of the data and checks `200` + full updated document after a successful `PUT`, `400` for a malformed body and a bad date, `404` for an unknown pair, `409` for a second `PUT` on the same pair, and that `data/lliuraments.json` is never modified by any test.

## Tests

- `tests/lliuraments.test.mjs` — `markDelivery` (success without mutating the input, `409` locked, `404` unknown ids).
- `tests/api.test.mjs` — `PUT /api/deliveries/:studentId/:practiceId`: `200` with the full updated document, `400` invalid body, `404` unknown pair, `409` already marked; the data file is never modified by tests.
