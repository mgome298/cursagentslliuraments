# T05 · Manage practices

Depends on: —

## Goal

The teacher adds a new practice (title and due date) and sees it appear as a new column, edits an existing practice's title or due date — which recomputes the on-time/late statuses and the days remaining accordingly — and deletes a practice, which removes its column and its deliveries.

## Context

The grid, the delivery lifecycle and student management are done: `webs/lliuraments.js` exports the pure helpers (`statusFor`, `practiceSummary`, `isValidDate`, `markDelivery`, `undoDelivery`, `addStudent`, `renameStudent`, `deleteStudent`) and the `Gestió` section already holds the student form. This task adds the practice write path: the API routes, their pure counterparts and the practice form in the `Gestió` section, which comes last on the page (after the table).

Data model (see PLAN.md): `practices` is `[{ id, title, dueDate }]` with auto-incremented integer ids (next id = max existing id + 1). Status is derived, never stored: editing a `dueDate` re-derives every delivery of that practice against the new date (`date <= dueDate` → on-time, `date > dueDate` → late); deleting a practice cascades to its deliveries, keyed by `practiceId`. The server keeps reading `data/lliuraments.json` on every request and saving it on every change (temp file, then rename), with no in-memory copy.

## Do not

- No student management (add, rename or delete a student): that is T04.
- No mobile layout or keyboard/accessibility polish beyond what the acceptance criteria list: that is T06.
- No changes to the delivery routes or to `markDelivery` and `undoDelivery`: a locked (already-marked) cell stays locked — editing a practice only re-derives its status, it never unlocks the cell or lets its date be edited.
- No npm dependencies, no build step, no framework.
- Do not touch PLAN.md or the task files in `tasks/` (owned by the orchestrator).
- Tests must not modify `data/lliuraments.json`: they run against a temporary copy.

## Acceptance criteria

1. **Server.** Three new routes, each answering `200` with the full updated document `{"practices": [...], "students": [...], "deliveries": [...]}` on success: `POST /api/practices` with body `{"title", "dueDate"}` creates a practice with the next auto id (max existing id + 1); `PUT /api/practices/:id` with the same body edits that practice's title or due date — every delivery of that practice then re-derives its status against the new `dueDate` (a delivery that was on time can become late and the other way round); `DELETE /api/practices/:id` (no body) removes the practice **and** every delivery whose `practiceId` is that id. A `POST` or `PUT` whose `title` is missing or blank (after trimming) or whose `dueDate` is not a valid `YYYY-MM-DD` calendar date answers `400` with `{"error": "message"}`; a `PUT` or `DELETE` with an unknown `:id` answers `404` with `{"error": "message"}`. Every error response changes nothing in `data/lliuraments.json`.

2. **Logic.** `webs/lliuraments.js` exports `addPractice(data, title, dueDate)` → `{ ok: true, data }` with a new document containing the practice under the next auto id (the input document is not mutated), and `{ ok: false, status: 400, error }` when `title` is missing or blank or `dueDate` fails `isValidDate`; `editPractice(data, practiceId, title, dueDate)` → `{ ok: true, data }` with a new document where that practice's `title` and `dueDate` are replaced — so `statusFor(delivery, practice)` re-derives every delivery of that practice against the new date — and `{ ok: false, status, error }` with `status` `400` for a blank title or an invalid `dueDate` and `404` for an unknown `practiceId`; `deletePractice(data, practiceId)` → `{ ok: true, data }` with a new document where that practice and every delivery with that `practiceId` are gone, and `{ ok: false, status: 404, error }` for an unknown `practiceId`. No DOM or `fetch` code in this file.

3. **Page.** The `Gestió` section keeps its `h2` `"Gestió"` and, after the student form, gains a form with the label `"Títol de la pràctica"`, the label `"Data de lliurament"` and a button `"Afegeix pràctica"`. Submitting it calls `POST /api/practices` and the page re-renders from the JSON response, without a reload: the new practice appears as a column whose `th scope="col"` shows the title and the due date as `DD/MM/YYYY`, every cell of the new column shows exactly `Pendent`, and the `"Resum de pràctiques"` card and the `Resum` list gain the new practice with its delivered percentage and its `Falten N dies` / `Avui és el lliurament` / `Fora de termini` line. Each practice column header shows two small text-only buttons `"Edita"` and `"Elimina"` (the delete button looks different from the other buttons). `"Edita"` replaces the header cell with a text input labelled `"Títol de la pràctica"`, a date input labelled `"Data de lliurament"` and the buttons `"Desa"` and `"Cancel·la"`; `"Desa"` calls `PUT /api/practices/<id>` and the page re-renders from the response: the column title and date update and every cell of that column re-derives its `Lliurat` / `Tard` / `Pendent` status against the new due date, `"Cancel·la"` changes nothing. `"Elimina"` opens a confirm dialog with the text `Vols eliminar la pràctica <títol> i tots els seus lliuraments?`; confirming calls `DELETE /api/practices/<id>` and the page re-renders: the column disappears and the practice's percentage and days-remaining line disappears from the Resum. On `400`, `404` or `409`, or when the server does not answer, the page shows a visible message in the `"Error: <message>"` format and the table keeps its previous state.

4. **Tests.** `npm test` passes. `tests/lliuraments.test.mjs` covers `addPractice` (new document with the next auto id, input document not mutated, `400` for a blank title and for an invalid `dueDate`), `editPractice` (title and date replaced, so `statusFor` re-derives a delivery against the new `dueDate` — a delivery that was on time becomes late and the other way round; `400` blank title or invalid date; `404` unknown id) and `deletePractice` (practice and its deliveries removed, `404` for an unknown id). `tests/api.test.mjs` starts `createServer` on port 0 with a temporary copy of the data and checks `200` + full updated document for `POST /api/practices`, `PUT /api/practices/:id` and `DELETE /api/practices/:id`; `400` with `{"error": "…"}` for a blank title, a missing `dueDate` and a bad date format; `404` with `{"error": "…"}` for an unknown id on `PUT` and `DELETE`; that a successful `DELETE /api/practices/1` leaves no delivery with `practiceId` 1 in the response or in the temporary data file; and that `data/lliuraments.json` is never modified by any test.

## Tests

- `tests/lliuraments.test.mjs` — `addPractice` (next auto id, no mutation of the input document, `400` blank title or invalid date), `editPractice` (status re-derived against the edited `dueDate`, `400` blank title or invalid date, `404` unknown id), `deletePractice` (cascade delete of the deliveries, `404` unknown id).
- `tests/api.test.mjs` — `POST /api/practices`, `PUT /api/practices/:id` and `DELETE /api/practices/:id`: `200` with the full updated document, `400` for an invalid body, `404` for an unknown id, cascade delete of the deliveries; the data file is never modified by tests.
