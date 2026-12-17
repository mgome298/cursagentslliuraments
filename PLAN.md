# Plan: Lliuraments — a single-teacher delivery-tracking web app

## Objective

A local web app for one teacher to track a group's project deliveries. It shows one table with a row per student and a column per practice; each cell shows whether the delivery was **submitted on time**, **late** or **pending**. The teacher marks a delivery by entering its date (once marked it is locked and can only be undone through a confirm dialog), and can add, rename and delete students and practices. The table shows per-student totals (submitted / late / pending) and per-practice delivery percentage and days remaining until the due date. No login, single user, runs on the teacher's machine at `http://localhost:3000` via `npm start`.

## Folder structure

```
cursagentslliuraments/
├── server.js              # HTTP server: static files + /api routes (Node built-ins only: node:http, node:fs, node:path…)
├── package.json           # "type": "module"; "start": "node server.js", "test": "node --test"; no dependencies
├── data/
│   └── lliuraments.json   # data file (read on every request, saved on every change; never cached in memory)
├── tests/
│   ├── lliuraments.test.mjs  # tests for the pure logic in webs/lliuraments.js (node:test + node:assert)
│   └── api.test.mjs          # API tests: start createServer on port 0 with a temporary copy of the data
└── webs/                  # everything the browser loads (nothing web-related lives at the repo root)
    ├── index.html         # the single page (the table)
    ├── styles.css         # all styles, no style attributes in the HTML
    ├── main.js            # DOM code: fetch /api, render, event handlers
    └── lliuraments.js     # PURE logic, one ES module used by both the page and server.js
```

- `webs/lliuraments.js` holds the app logic as pure functions, separate from the DOM code (`main.js`) and from the server. `server.js` imports it directly, so `node --test` can test it without a browser or an install step.
- `server.js` is thin: URL routing, JSON body parsing, static file serving from `webs/`, and calls into `webs/lliuraments.js`. It exports `createServer(dataFile)` (the server without listening); it only listens on `process.env.PORT || 3000` with `data/lliuraments.json` when run directly.
- The page gets data from `GET /api/data` with `fetch` and `cache: "no-store"`, and saves every change through the API: it never reads the JSON file directly and carries no data written in its code or HTML.

## Data model (`data/lliuraments.json`)

```json
{
  "practices":  [{ "id": 1, "title": "Practice 1", "dueDate": "2026-02-15" }],
  "students":   [{ "id": 1, "name": "Anna García", "group": "2DAM" }],
  "deliveries": [{ "studentId": 1, "practiceId": 1, "date": "2026-02-20" }]
}
```

- `id`s are auto-incremented integers (next id = max existing id + 1).
- `deliveries` is keyed by the unique pair `(studentId, practiceId)`; `date` is the delivery date (`YYYY-MM-DD`).
- **Status is derived, never stored**: no delivery → `pending`; `date <= dueDate` → `on-time`; `date > dueDate` → `late`. This keeps the file consistent and the logic trivially testable.

## API (all JSON under `/api`)

| Method & path | Effect |
|---|---|
| `GET /api/data` | returns the whole document (students, practices, deliveries) |
| `POST /api/students` `{ name, group }` | create student (id auto) |
| `PUT /api/students/:id` `{ name, group }` | rename / change group |
| `DELETE /api/students/:id` | delete student **and** its deliveries |
| `POST /api/practices` `{ title, dueDate }` | create practice |
| `PUT /api/practices/:id` `{ title, dueDate }` | edit practice |
| `DELETE /api/practices/:id` | delete practice **and** its deliveries |
| `PUT /api/deliveries/:studentId/:practiceId` `{ date }` | mark a delivery (409 if already marked → locked) |
| `DELETE /api/deliveries/:studentId/:practiceId` | undo a delivery (removes the entry) |

Errors return JSON: `400` invalid payload (missing/blank name, bad date format, etc.), `404` unknown id, `409` locked delivery. Unknown `/api/*` paths → 404.

## Testing strategy

**Automated (`node --test`, nothing installed, no browser needed):**
- `test/summary.test.js` — pure logic in `logic.js`: status from `date` vs `dueDate` (on-time / late / pending, including the boundary "due date itself counts as on time"); per-student submitted/late/pending counts; per-practice delivery % and days-remaining (negative = overdue, zero = due today).
- `test/store.test.js` — `store.js` against a temporary `data/` file: id auto-increment; cascade delete of deliveries when a student or practice is removed; rejecting a duplicate delivery (locked); undo removes the entry; invalid input rejected before writing; the file survives a reload (load → mutate → save → reload).

**Manual checklist (done by hand in the browser):**
- Visual design quality, mobile layout (horizontal table scroll on narrow screens), accessibility (keyboard navigation, status announced as text and not only by color, readable contrast).
- The confirm dialog when undoing a delivery.
- Dates entered through the native date picker.
- Behavior with an empty `data/lliuraments.json` and with a hand-edited one (the teacher may edit the file directly).

## The six features, in build order

1. **Read-only table served from disk** — The teacher starts the server with `npm start`, opens `http://localhost:3000` and sees the complete grid of students × practices with each cell showing on-time / late / pending, plus per-student totals and per-practice delivery % and days-to-deadline, all computed from a hand-written `data/lliuraments.json`; nothing is editable yet.
2. **Mark a delivery** — The teacher clicks an empty (pending) cell, picks the delivery date in a date picker and confirms, and the cell immediately turns green (on time) or amber (late), with the row and column totals updating on the spot.
3. **Locked cells and undo** — The teacher can no longer change a marked cell by clicking it (the cell is locked and shows its date on hover/focus); to change a mistake they press an explicit "undo" button that first asks for confirmation, and after confirming the cell goes back to pending.
4. **Manage students** — The teacher adds a new student (name and group) and sees them appear as a new row with all cells pending, renames an existing student, and deletes a student, which removes their row and all their deliveries.
5. **Manage practices** — The teacher adds a new practice (title and due date) and sees it appear as a new column, edits an existing practice's title or due date (recomputing on-time/late statuses and days remaining accordingly), and deletes a practice, which removes its column and its deliveries.
6. **Polish: mobile and accessibility** — The teacher can comfortably use the app on a phone (sticky first column and header, horizontal scroll, readable touch targets) and navigate the whole table with the keyboard alone, with statuses announced as text to screen readers — the app now looks and feels like a finished product.

---

Two small decisions made that may be revisited before implementation:

- **Due date itself counts as on time** (`date <= dueDate` → on-time). Change if "late" should include the due date itself.
- **Deleting a student/practice cascades to their deliveries** (otherwise the table would show ghost statuses for deleted rows/columns).

## Tasks

- 1:[done] T01 · Read-only table served from disk — `tasks/T01-read-only-table.md`
- 2:[done] T02 · Mark a delivery — `tasks/T02-mark-a-delivery.md` (Depends on: T01)
- 3:[done] T03 · Locked cells and undo — `tasks/T03-locked-cells-and-undo.md` (Depends on: T02)
- 4:[done] T04 · Manage students — `tasks/T04-manage-students.md`
- 5:[done] T05 · Manage practices — `tasks/T05-manage-practices.md`
- 6:[done] T06 · Polish: mobile and accessibility — `tasks/T06-polish-mobile-and-accessibility.md` (Depends on: T03, T04, T05)
- 7:[done] T07 · Filter the students table by name — `tasks/T07-filter-students-by-name.md`

## Activity 5 progress

- **Status:** done — all 10 steps of T5 · Projecte «Lliuraments» completed.
- **Done:** steps 1–10 — MCPs documented in `AGENTS.md`; issue #1 created; task T07 created, implemented and validated (`npm test` 66/66); Playwright capture saved to `docs/captures/lliuraments.png`; issue #1 commented with the implementing commit and closed as completed; the own `deliveries` MCP created in `.agents/mcp/deliveries/` (12/12 tests), registered in `opencode.json` and exercised end-to-end; `AGENTS.md` updated with the three MCPs; all changes committed, tagged `t5` and pushed.
- **Details:** see `resum_activitat_5.md`.

## Activity 6 progress

- **Status:** done — all 4 steps of T6 · Projecte «Lliuraments» completed.
- **Done:** steps 1–4 — "Lliuraments" spreadsheet created and filled from `data/lliuraments.json` with the Google Drive/Sheets MCPs (one row per student: on-time, late, pending); shared with the teacher manually in the Drive UI (the Drive MCP has no permission-creation tool); `AGENTS.md` updated with the Google MCPs and `.playwright-mcp/`; all changes committed, tagged `t6` and pushed.
- **Details:** see `resum_activitat_6.md`.

## Activity 7 progress

- **Status:** done — all steps of Activity 7 completed.
- **Done:** steps 1–6 — `local-rag` MCP configured in `opencode.json` (with `.rag/` git-ignored and the other MCPs disabled locally); `documents/` indexed (2 documents, 648 chunks); `AGENTS.md` updated with the `# Local RAG` section, the `local-rag` MCP line and the new structure; `docs/normativa.md` written with literal quotes and page links from the NOFC; all changes committed and tagged `t7`.
- **Details:** see `resum_activitat_7.md`.
