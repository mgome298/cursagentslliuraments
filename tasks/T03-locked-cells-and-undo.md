# T03 · Locked cells and undo

Depends on: T02

## Goal

A marked cell can no longer be changed by clicking it: it is locked and shows its delivery date on hover and focus. To fix a mistake the teacher presses an explicit `"Desfés"` button that first asks for confirmation; after confirming, the cell goes back to `Pendent` and the totals update on the spot.

## Context

T02 let the teacher mark a delivery through `PUT /api/deliveries/:studentId/:practiceId` (which already answers `409` for a second write to the same pair). This task completes the lifecycle of a delivery: the locked state becomes visible and usable on the page, and the undo path `DELETE /api/deliveries/:studentId/:practiceId` removes the entry so the cell returns to pending.

Data model (see PLAN.md): status stays derived — removing the delivery entry returns the pair to `pending`. The server keeps reading the data file on every request and saving it on every change (temp file, then rename).

## Do not

- No way to re-mark or edit a locked cell: the only way back to pending is the undo button (re-marking an undone pair goes through the normal T02 path).
- No adding, renaming or deleting students or practices: that is T04 and T05.
- No mobile layout or keyboard/accessibility polish beyond what the acceptance criteria list: that is T06.
- No npm dependencies, no build step, no framework.
- Do not touch PLAN.md or the task files in `tasks/` (owned by the orchestrator).
- Tests must not modify `data/lliuraments.json`: they run against a temporary copy.

## Acceptance criteria

1. **Server.** `DELETE /api/deliveries/:studentId/:practiceId` (no body) removes the delivery entry for that pair and answers `200` with the full updated document `{"practices": [...], "students": [...], "deliveries": [...]}`; the removed pair then computes as `pending`. An unknown `studentId` or `practiceId`, or a pair without a delivery, answers `404` with `{"error": "message"}` and changes nothing in `data/lliuraments.json`. `PUT /api/deliveries/:studentId/:practiceId` on an already-marked pair keeps answering `409` with `{"error": "message"}` and changes nothing.
2. **Logic.** `webs/lliuraments.js` exports `undoDelivery(data, studentId, practiceId)` → `{ ok: true, data }` with a new document that no longer contains that delivery entry (the input document is not mutated) when the pair has a delivery, and `{ ok: false, status: 404, error }` when the pair is unknown or has no delivery; `statusFor(delivery, practice)` returns `"pending"` for the undone pair, which makes the cell render as `Pendent` again.
3. **Page.** A marked cell shows its status text and its date as `DD/MM/YYYY`; the date is also announced to assistive tech on hover and keyboard focus via a `title` attribute (for example `title="20/02/2026"`). Clicking the cell does nothing: a marked cell has no date picker and no `Desa` button — clicking it never changes data. Each marked cell has a small text-only button `"Desfés"`; clicking it opens a confirm dialog with the text `Vols desfer el lliurament del <DD/MM/YYYY>?`. Confirming calls `DELETE /api/deliveries/<studentId>/<practiceId>` and the page re-renders from the JSON response: the cell shows exactly `Pendent` and the student's `Entregats: N · Tardans: N · Pendents: N` and the practice's percentage and `Falten N dies` line update on the spot, without a reload. Cancelling the dialog changes nothing. On `404` or `409`, or when the server does not answer, the page shows a visible message in the `"Error: <message>"` format and the cell keeps its state.
4. **Tests.** `npm test` passes. `tests/lliuraments.test.mjs` covers `undoDelivery`: an undone pair returns `{ ok: true, data }` where `statusFor` now returns `"pending"`, and the input document is not mutated; an unmarked pair and an unknown id return `{ ok: false, status: 404 }`. `tests/api.test.mjs` starts `createServer` on port 0 with a temporary copy of the data and checks `200` + full updated document after `DELETE` (the entry is gone from the response and from the data file), `404` with `{"error": "…"}` when undoing an unmarked pair, `409` with no change when `PUT`-ing an already-marked pair, and that `data/lliuraments.json` is never modified by any test.

## Tests

- `tests/lliuraments.test.mjs` — `undoDelivery` (undo returns `pending` via `statusFor`; no mutation of the input document; `404` for unmarked pairs and unknown ids).
- `tests/api.test.mjs` — `DELETE /api/deliveries/:studentId/:practiceId`: `200` with the full updated document and the entry removed, `404` for an unmarked pair, `409` for re-marking a locked pair via `PUT`; the data file is never modified by tests.
