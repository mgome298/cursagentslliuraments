---
name: project-design
description: Visual and interaction design rules for this project's pages — the app must look like a finished product, not a prototype. Use it when writing or changing HTML, CSS or page JavaScript.
---

# Page design — finished product, not prototype

The table is the heart of the app and the page must look and feel like a finished product. Apply every rule below when writing or changing HTML, CSS or page JavaScript.

## Structure

- Semantic HTML: a `header` with the app name in an `h1`, a `main`, one `section` with its own `h2` per block, and a `footer`.
- The `html` element carries `lang="ca"`. The `head` contains `meta charset`, `meta viewport` and a descriptive `title`.

## Styles

- All styles live in `webs/styles.css`. No `style` attributes in the HTML and no styles set from JavaScript.
- Colors, spacing and radii are defined once as CSS custom properties in `:root` and reused from there.
- One single font family: the system font stack. Base font size of 16px or more.
- Content is centered with a maximum width of 1280px. Every block is a card: white background, soft border, rounded corners, sitting on a light-gray page background.

## Tables

- Header cells use `th` with `scope="col"`; the student name in each row is a `th` with `scope="row"`.
- Rows are separated by a thin line; cells have enough padding to breathe.
- Every data cell carries a `data-label` attribute with its column's title; mobile CSS uses it (see Mobile).

## Status states

- Statuses are shown as badges: text plus a soft background color — green for *Lliurat*, amber for *Tard*, gray for *Pendent*.
- Color is never the only clue: the status text is always present.

## Density (from 700px wide up)

- The main table is the centerpiece of the page and must be compact.
- Each row has a single line of content and never exceeds 56px in height. Inside a cell, the status badge and the date sit side by side, never stacked; the date is small text.
- Actions (Edit, Delete) are small text-only buttons with no background and no border. In a student row they sit next to the name, on the same line.
- A practice header is narrow: the column has `max-width: 200px`, the title may take two lines (`white-space: normal`) and, below it on one line of small text, the due date, the days remaining and the actions.
- The student-name column is at most 280px wide.
- With this density, three practices plus the summary columns fit with no horizontal scroll in a 1280px window.
- The first column stays fixed (`position: sticky`) when the table scrolls horizontally.

## Page order

- The table comes first; the forms for adding students and practices come last.

## Controls

- Everything clickable is a real `button` element with visible text. Every form field has its own `label`.
- Delete buttons look different from the other buttons.
- Every action gives visible feedback: the table updates, and on failure a clear message appears.

## Accessibility

- AA text contrast, visible focus on every interactive element, and nothing that depends on the mouse alone (keyboard-only operation must work).

## Mobile (below 700px wide)

Inside a `@media (max-width: 699px)` query, with CSS only and no HTML change:

- The main table stops being a grid and becomes one card per student. `table`, `tbody`, `tr` and `td` switch to `display: block`.
- Each `tbody` row is a card: border, radius and margin.
- The name cell takes the full width at the top of the card, with the full name readable (never truncated or hidden) and its actions below or beside it; it is not sticky here.
- Each data cell is one line of the card: on the left, the column title, rendered with `::before` and `content: attr(data-label)`; on the right, the cell content.
- The label takes at least half the line's width and never breaks mid-word (no `word-break: break-all`).
- The table header is still visible: each practice `th` is a block with the title, the date and the actions stacked vertically, before the cards. The other header `th` elements — the corner one and the summary columns — are hidden: on mobile only the practice headers show.
- The footer row shows as one more card.
- The page never has horizontal scroll at any width from 360px up: no element is wider than the viewport.

## Responsive

- The page must look right from 360px wide up to desktop.

## Messages

- While data loads, when loading or saving fails, and whenever a list is empty, the page shows a clear message in Catalan.
