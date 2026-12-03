# AGENTS.md — OpenCode harness for this project

This repository uses a Spec Driven Development harness: task files in `tasks/`, a task board in PLAN.md, three agents (`.agents/agents/`) and two skills (`.agents/skills/`). `.opencode` is a symlink to `.agents/`; always write to `.agents/`, never to `.opencode/`.

## When the task flow runs

The task workflow below runs **only** when the user runs the `/next-task` command or explicitly asks to continue task-driven development. For normal prompts — greetings, questions, debugging help, one-off fixes — answer normally and do **not** touch the "## Tasks" section of PLAN.md.

## Task-driven development

- Each task is one Markdown file in `tasks/`, with its acceptance criteria. Task files are created as needed; do not invent tasks.
- The "## Tasks" section of PLAN.md is the **only** source of truth for task order and status. Statuses: `N:[backlog]`, `N:[ready]`, `N:[in progress]`, `N:[in review]`, `N:[done]`.
- `/next-task` (agent: orchestrator) picks the `[ready]` task with the lowest N, implements that one task only, validates every acceptance criterion, marks the task `[done]` only when all of them pass and `npm test` passes, and makes one commit `"TXX: <title>"`. If validation fails, the task goes back to `[ready]` with the reason written below it in PLAN.md and nothing is committed.
- One task at a time, always. After finishing (or failing) a task, stop and report — even if other tasks are ready.

## Agents

- **orchestrator** (primary) — coordinates. Reads "## Tasks" in PLAN.md, delegates implementation to the programmer and validation to the reviewer, and edits only PLAN.md's "## Tasks" section. Makes the commit itself, one per task.
- **programmer** (subagent) — implements exactly one task with small, dependency-free changes and reports the files it changed. Loads the `project-design` skill when the task touches HTML or CSS. Never edits PLAN.md or `tasks/`.
- **reviewer** (subagent) — reviews the changed files, checks every acceptance criterion, runs `npm test` and includes its output in the report. Never edits files and never runs `npm start`.

## Skills

- **project-design** — visual and interaction design rules for the pages (structure, styles, tables, status badges, density, controls, accessibility, mobile). Used when writing or changing HTML, CSS or page JavaScript.
- **code-review** — ordered review checklist for this stack (acceptance criteria, regressions, data through the API only, server validation and routing, `textContent` only, design compliance, simplicity). Used when reviewing a task's changed files, before a task can be marked done.

## Project structure

- `server.js` (repo root) — the only server file: static files + `/api` JSON routes, Node built-ins only (`node:http`, `node:fs`, `node:path`…). It exports `createServer(dataFile)` and only listens when run directly.
- `webs/` — everything the browser loads: `index.html`, `styles.css`, `main.js` (DOM code) and `lliuraments.js` (pure logic, shared by page and server). No web files at the repo root.
- `data/lliuraments.json` — the data file, read on every request and saved on every change.
- `tests/` — `lliuraments.test.mjs` (pure logic) and `api.test.mjs` (API over a temporary copy of the data).
- The app runs with `npm start` and opens at `http://localhost:3000`.

## Validation

- Run `npm test` (`node --test`, nothing installed) after every change; a task is done only when all tests pass, not only the new ones.
- Nobody runs `npm start` to validate: it never exits. Tests that need the server start `createServer` on port 0 with a temporary copy of the data and close it afterwards.
- No test may modify `data/lliuraments.json`.

## Language

- The harness (agents, commands, skills and this AGENTS.md), code, comments, file and function names, JSON keys, PLAN.md, task files and commit messages are **always written in English**, even when the user writes in Catalan.
- The only Catalan allowed is user-facing text shown in the web UI and the README.md.
- Answer the user in the user's own language.
