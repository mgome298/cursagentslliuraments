# T07 · Filter the students table by name

Depends on: —

## Goal

The teacher types text into a search field above the grid and the table immediately shows only the rows of the students whose name contains that text, without a page reload; clearing the field brings every student back.

## Context

GitHub issue #1 (mgome298/cursagentslliuraments): "Filtrar la taula d'alumnes pel nom".

The grid, the delivery lifecycle, student management, practice management and the mobile/accessibility polish are done: `webs/lliuraments.js` exports the pure helpers (`statusFor`, `studentSummary`, `practiceSummary`, `formatDate`, `isValidDate`, `markDelivery`, `undoDelivery`, `addStudent`, `renameStudent`, `deleteStudent`, `addPractice`, `editPractice`, `deletePractice`) and `webs/main.js` renders the students × practices grid from `GET /api/data`. This task adds a client-side, view-only filter over the student rows: a new pure helper plus a search field in the page. It changes no API route, no data model and no existing helper.

The filter is purely visual: it never writes to the API or to `data/lliuraments.json`. Matching is a case-insensitive substring test on the student name; the query is trimmed, so a blank or whitespace-only query shows every student.

## Do not

- No filtering by group, by practice or by delivery status: name only.
- No persistence of the filter text and no new API route: the filter lives in the page only.
- No changes to the data model, to the existing routes or to the existing pure helpers (`statusFor`, `studentSummary`, `practiceSummary`, …): the filter is a new read-only helper.
- No npm dependencies, no build step, no framework.
- Do not touch PLAN.md or the task files in `tasks/` (owned by the orchestrator).
- Tests must not modify `data/lliuraments.json`: they run against a temporary copy.

## Acceptance criteria

1. **Logic.** `webs/lliuraments.js` exports `filterStudentsByName(students, query)` → a new array with the students whose `name` contains `query` as a case-insensitive substring, in their original order; the input array is not mutated. A `query` that is missing, not a string, blank or whitespace-only returns a copy of every student. No DOM or `fetch` code in this file.

2. **Page.** The "Avaluació contínua" section gains, above the table, a text input labelled `"Cerca d'alumnes"`. Typing filters the grid rows live (no reload): only the students whose name contains the text (case-insensitive substring) keep their row, and every other row disappears. Clearing the input (or leaving only whitespace) shows all students again. When at least one student exists but none matches, the grid area shows the message `"Cap alumne coincideix amb el filtre"` instead of a bare header. The filter is view-only: it issues no `fetch` request and changes nothing in `data/lliuraments.json`; the per-student statuses and the "Resum de pràctiques" percentages keep their values. The input does not break the mobile layout (the table stays horizontally scrollable).

3. **Tests.** `npm test` passes. `tests/lliuraments.test.mjs` covers `filterStudentsByName`: a case-insensitive substring match keeps the right students in order and leaves the input array unchanged; a query that matches nothing returns an empty array; a blank, whitespace-only or missing query returns every student.

## Tests

- `tests/lliuraments.test.mjs` — `filterStudentsByName` (case-insensitive substring match without mutating the input, empty result when nothing matches, every student for a blank/whitespace/missing query).