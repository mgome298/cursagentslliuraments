# T04 · Manage students

Depends on: —

## Goal

The teacher adds a new student (name and group) and sees them appear as a new row with every cell `Pendent`, renames an existing student and deletes a student, which removes their row and all of their deliveries.

## Context

The read-only grid (T01) and the delivery lifecycle (T02, T03) are done: the page renders one row per student from `GET /api/data`, the `Gestió` section is a placeholder card (`"Encara no hi ha cap gestió disponible."`) and `webs/lliuraments.js` already exports pure helpers (`statusFor`, `studentSummary`, `practiceSummary`, `formatDate`, `isValidDate`, `markDelivery`, `undoDelivery`). This task adds the student write path: the API routes, their pure counterparts in `webs/lliuraments.js` and the management form in the `Gestió` section.

Data model (see PLAN.md): `students` is `[{ id, name, group }]` with auto-incremented integer ids (next id = max existing id + 1). Deleting a student cascades to their deliveries, keyed by `studentId`. The server keeps reading `data/lliuraments.json` on every request and saving it on every change (temp file, then rename), with no in-memory copy.

## Do not

- No practice management (add, edit or delete a practice): that is T05.
- No mobile layout or keyboard/accessibility polish beyond what the acceptance criteria list: that is T06.
- No changes to the delivery routes or to `markDelivery` and `undoDelivery`: the undo of a delivery stays exactly as T03 leaves it.
- No npm dependencies, no build step, no framework.
- Do not touch PLAN.md or the task files in `tasks/` (owned by the orchestrator).
- Tests must not modify `data/lliuraments.json`: they run against a temporary copy.

## Acceptance criteria

1. **Server.** Three new routes, each answering `200` with the full updated document `{"practices": [...], "students": [...], "deliveries": [...]}` on success: `POST /api/students` with body `{"name", "group"}` creates a student with the next auto id (max existing id + 1); `PUT /api/students/:id` with the same body renames that student or changes their group; `DELETE /api/students/:id` (no body) removes the student **and** every delivery whose `studentId` is that id. A `POST` or `PUT` whose `name` is missing or blank (after trimming) answers `400` with `{"error": "message"}`; a `PUT` or `DELETE` with an unknown `:id` answers `404` with `{"error": "message"}`. Every error response changes nothing in `data/lliuraments.json`.

2. **Logic.** `webs/lliuraments.js` exports `addStudent(data, name, group)` → `{ ok: true, data }` with a new document containing the student under the next auto id (the input document is not mutated), and `{ ok: false, status: 400, error }` when `name` is missing or blank; `renameStudent(data, studentId, name, group)` → `{ ok: true, data }` with a new document where that student's `name` and `group` are replaced, and `{ ok: false, status, error }` with `status` `400` for a missing or blank `name` and `404` for an unknown `studentId`; `deleteStudent(data, studentId)` → `{ ok: true, data }` with a new document where that student and every delivery with that `studentId` are gone, and `{ ok: false, status: 404, error }` for an unknown `studentId`. No DOM or `fetch` code in this file.

3. **Page.** The `Gestió` section keeps its `h2` `"Gestió"` and drops the placeholder text: it now holds a form with the label `"Nom de l'alumne"`, the label `"Grup"` and a button `"Afegeix alumne"`. Submitting it calls `POST /api/students` and the page re-renders from the JSON response, without a reload: the new student appears as a row whose name is in a `th scope="row"` and whose practice cells all show exactly `Pendent`. Each student row shows, beside the name on the same line, two small text-only buttons `"Canvia el nom"` and `"Elimina"` (the delete button looks different from the other buttons). `"Canvia el nom"` replaces the name cell with a text input labelled `"Nom de l'alumne"` and the buttons `"Desa"` and `"Cancel·la"`; `"Desa"` calls `PUT /api/students/<id>` and the row shows the new name, `"Cancel·la"` changes nothing. `"Elimina"` opens a confirm dialog with the text `Vols eliminar l'alumne <nom> i tots els seus lliuraments?`; confirming calls `DELETE /api/students/<id>` and the page re-renders: the row disappears and the student's `Entregats: N · Tardans: N · Pendents: N` line disappears from the Resum. On `400`, `404` or `409`, or when the server does not answer, the page shows a visible message in the `"Error: <message>"` format and the table keeps its previous state.

4. **Tests.** `npm test` passes. `tests/lliuraments.test.mjs` covers `addStudent` (new document with the next auto id, input document not mutated, `400` for a missing or blank name), `renameStudent` (name and group replaced, `400` blank name, `404` unknown id) and `deleteStudent` (student and their deliveries removed, `404` for an unknown id). `tests/api.test.mjs` starts `createServer` on port 0 with a temporary copy of the data and checks `200` + full updated document for `POST /api/students`, `PUT /api/students/:id` and `DELETE /api/students/:id`; `400` with `{"error": "…"}` for a missing or blank name; `404` with `{"error": "…"}` for an unknown id on `PUT` and `DELETE`; that a successful `DELETE /api/students/1` leaves no delivery with `studentId` 1 in the response or in the temporary data file; and that `data/lliuraments.json` is never modified by any test.

## Tests

- `tests/lliuraments.test.mjs` — `addStudent` (next auto id, no mutation of the input document, `400` blank name), `renameStudent` (rename, `400` blank name, `404` unknown id), `deleteStudent` (cascade delete of the deliveries, `404` unknown id).
- `tests/api.test.mjs` — `POST /api/students`, `PUT /api/students/:id` and `DELETE /api/students/:id`: `200` with the full updated document, `400` for an invalid body, `404` for an unknown id, cascade delete of the deliveries; the data file is never modified by tests.
