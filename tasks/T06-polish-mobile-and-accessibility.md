# T06 · Polish: mobile and accessibility

Depends on: T03, T04, T05

## Goal

The teacher can comfortably use the app on a phone (sticky first column and header, horizontal scroll, readable touch targets) and navigate the whole table with the keyboard alone, with statuses announced as text to screen readers — the app now looks and feels like a finished product.

## Context

Everything functional is built: the grid (T01), marking a delivery (T02), locked cells and undo (T03) and the student and practice management (T04, T05). This task adds no feature and no data: it polishes what exists, following the `project-design` skill (density, mobile, accessibility). The page already has a `.table-wrap` wrapper with `overflow-x: auto`, a `@media (min-width: 700px)` block (fixed `table-layout`, sticky first column) and a `@media (max-width: 699px)` block (each row becomes a card, `data-label` supplies the column title per cell); `styles.css` already gives `button`, `input` and `td.editable` a visible `:focus-visible` outline. What is missing: the header row is not sticky while the table scrolls, the management forms and the per-row and per-column action buttons (date picker, `Desfés`, `Canvia el nom`, `Elimina`, `Edita`, `Desa`, `Cancel·la`) are not covered by the mobile and density rules, and the new controls from T04 and T05 have no keyboard path.

Data model (see PLAN.md): nothing changes — no route, no handler and no data is added or removed.

## Do not

- No new API routes, no change to any existing route and no change to the pure functions in `webs/lliuraments.js`: this task touches `webs/index.html`, `webs/styles.css` and, only where needed to wire keyboard access, `webs/main.js`.
- No new feature: marking, undo, student management and practice management stay exactly as T02–T05 leave them.
- No npm dependencies, no build step, no framework, no external font or icon library.
- Do not touch PLAN.md or the task files in `tasks/` (owned by the orchestrator).
- Tests must not modify `data/lliuraments.json`: they run against a temporary copy.

## Acceptance criteria

1. **Server.** No new route is needed and none is added: `GET /api/data`, `PUT /api/deliveries/:studentId/:practiceId` and `DELETE /api/deliveries/:studentId/:practiceId`, `POST`/`PUT`/`DELETE /api/students(/:id)` and `POST`/`PUT`/`DELETE /api/practices(/:id)` keep answering exactly as T01–T05 leave them, and the static files keep being served from `webs/` with the right `Content-Type`.

2. **Logic.** No new pure function and no change to the ones `webs/lliuraments.js` already exports: the mobile and keyboard support lives only in `styles.css` and in the DOM code (`main.js`), never in the logic module.

3. **Page.** From 360px wide up the page never scrolls horizontally and nothing is wider than the viewport. From 700px up: the main table keeps `table-layout: fixed`, every row stays a single line never taller than 56px with the status badge and the date side by side, the first column (student name, at most 280px) stays `position: sticky` while the table scrolls horizontally and the header row stays `position: sticky` at `top: 0` above the scrolling cells; the per-row and per-column action buttons (`Desfés`, `Canvia el nom`, `Edita`, `Elimina`, `Desa`, `Cancel·la`) are small text-only buttons with no background and no border, the student actions sit next to the name on the same line and the practice header keeps `max-width: 200px` with the title, the due date, the days remaining and the actions on lines of small text below it. Below 700px, with CSS only and no HTML change: each `tbody` row is a card (border, radius, margin), the name cell takes the full width at the top of the card with the full name readable and its actions below or beside it, each data cell is one line with the column title on the left (via `::before` and `content: attr(data-label)`, at least half the line's width, never broken mid-word) and the cell content on the right, and the practice `th` elements stack as blocks before the cards while the other header `th` elements stay hidden. Keyboard and screen readers: every control is a real `button` element or a labelled input reachable by Tab with a visible focus outline, a pending cell opens its date picker with Enter and Space, and every data cell keeps its `data-label` (`"<practice title>: <status>"`) and its `aria-label` so its status is announced as text and not only by colour.

4. **Tests.** `npm test` passes with no new automated test required: the existing `tests/lliuraments.test.mjs` and `tests/api.test.mjs` keep passing unchanged. The manual checklist is verified by hand in the browser at 360px and at desktop width: horizontal scroll with the sticky first column and header; the date picker, the `Desfés` button, the student rename and delete and the practice edit and delete all reachable with the keyboard alone; statuses announced as text to a screen reader; readable AA contrast on every badge and button; and correct behaviour with an empty `data/lliuraments.json` and with a hand-edited one, always against a temporary copy so the real `data/lliuraments.json` is never modified by any test.

## Tests

- `tests/lliuraments.test.mjs` — unchanged: the pure logic is not touched by this task.
- `tests/api.test.mjs` — unchanged: the API keeps answering exactly as before.
- Manual (browser, no automation): no horizontal scroll from 360px up; sticky first column and header on desktop; row height ≤ 56px and single-line rows from 700px up; mobile card layout with `data-label` titles below 700px; full keyboard navigation (Tab, Enter, Space) with visible focus; status text announced to screen readers; empty and hand-edited data files render without errors.
