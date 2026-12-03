// Page code: fetches /api/data and renders the grid, the practice summaries
// and the Resum section. A pending cell is editable: clicking it opens a date
// picker that saves through PUT /api/deliveries/... and re-renders the page
// from the server response, without a reload.

import {
  markDelivery,
  statusFor,
  studentSummary,
  practiceSummary,
  formatDate,
} from "./lliuraments.js";

const STATUS_LABELS = { "on-time": "Lliurat", late: "Tard", pending: "Pendent" };

const app = document.getElementById("app");

// The document currently shown, so the page can re-render from it.
let lastData = null;

// State of the cell being edited (null when none) and the last error message.
// Both are consumed by the next render, so saving or cancelling re-renders
// the whole page from the data the server returns.
let editingCell = null;
let errorMessage = null;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function section(titleText, body) {
  const heading = element("h2", null, titleText);
  const block = element("section", "card");
  block.append(heading, body);
  return block;
}

function daysText(daysRemaining) {
  if (daysRemaining === 0) return "Avui és el lliurament";
  if (daysRemaining < 0) return "Fora de termini";
  return `Falten ${daysRemaining} ${daysRemaining === 1 ? "dia" : "dies"}`;
}

function percentText(percent) {
  return `${percent.toLocaleString("ca-ES", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% entregat`;
}

function renderError(message) {
  const error = element("p", "error", `Error: ${message}`);
  app.replaceChildren(error);
}

// A pending cell in editing mode: date picker + Desa + Cancel·la.
function editingCellContent(student, practice, today) {
  const label = element("label", "editor-label", "Data de lliurament");
  const input = element("input", "editor-date");
  input.type = "date";
  input.value = today;
  label.htmlFor = input.id = `date-${student.id}-${practice.id}`;

  const save = element("button", "btn", "Desa");
  save.type = "button";
  save.dataset.action = "save";
  save.dataset.studentId = String(student.id);
  save.dataset.practiceId = String(practice.id);

  const cancel = element("button", "btn", "Cancel·la");
  cancel.type = "button";
  cancel.dataset.action = "cancel";

  return [label, input, save, cancel];
}

// A pending cell waiting to be marked: a clickable badge.
function pendingCellContent(student, practice, status) {
  const cell = element("td", "status pending editable");
  cell.dataset.action = "edit";
  cell.dataset.studentId = String(student.id);
  cell.dataset.practiceId = String(practice.id);
  cell.tabIndex = 0;
  cell.setAttribute(
    "aria-label",
    `${student.name} — ${practice.title}: ${STATUS_LABELS[status]}. Per marcar el lliurament, prem Intro.`,
  );
  cell.append(element("span", "badge", STATUS_LABELS[status]));
  return cell;
}

function render(data) {
  const { practices, students, deliveries } = data;
  const today = new Date().toISOString().slice(0, 10);

  // A failed save shows the error and keeps the cell's previous state.
  const error = errorMessage;
  errorMessage = null;
  const feedback = [];
  if (error) feedback.push(element("p", "error", `Error: ${error}`));

  // Main grid: one row per student, one column per practice.
  const table = element("table", "grid");
  const headRow = element("tr");
  headRow.append(element("th", null, "Alumne"), element("th", null, "Grup"));
  for (const practice of practices) {
    const th = element("th", "practice-col", practice.title);
    th.scope = "col";
    th.append(element("span", "col-date", formatDate(practice.dueDate)));
    headRow.append(th);
  }
  const head = element("thead");
  head.append(headRow);

  const body = element("tbody");
  for (const student of students) {
    const row = element("tr");
    const nameCell = element("th", "student", student.name);
    nameCell.scope = "row";
    row.append(nameCell, element("td", "group", student.group));
    for (const practice of practices) {
      const delivery = deliveries.find(
        (item) => item.studentId === student.id && item.practiceId === practice.id,
      );
      // The same statusFor as the server colours the cell.
      const status = statusFor(delivery, practice);
      let cell;
      if (
        !delivery &&
        editingCell &&
        editingCell.studentId === student.id &&
        editingCell.practiceId === practice.id
      ) {
        cell = element("td", "status pending editing");
        cell.dataset.label = `${practice.title}: ${STATUS_LABELS[status]}`;
        cell.append(...editingCellContent(student, practice, today));
      } else if (!delivery) {
        cell = pendingCellContent(student, practice, status);
      } else {
        cell = element("td", `status ${status}`);
        cell.dataset.label = `${practice.title}: ${STATUS_LABELS[status]}`;
        cell.append(
          element("span", "badge", STATUS_LABELS[status]),
          element("span", "date", formatDate(delivery.date)),
        );
      }
      row.append(cell);
    }
    body.append(row);
  }
  table.append(head, body);
  const gridSection = section("Avaluació contínua", element("div", "table-wrap"));
  gridSection.querySelector(".table-wrap").append(table);

  // One card per practice with its own heading and summary.
  const practiceSection = element("section", "card");
  practiceSection.append(element("h2", null, "Resum de pràctiques"));
  for (const practice of practices) {
    const summary = practiceSummary(deliveries, practice, today, students.length);
    const card = element("article", "practice");
    card.append(
      element("h2", null, `${practice.title} — ${formatDate(practice.dueDate)}`),
      element("p", null, `${percentText(summary.percent)} · ${daysText(summary.daysRemaining)}`),
    );
    practiceSection.append(card);
  }

  // Resum: counters per student and progress per practice.
  const resum = section("Resum", element("ul", "resum"));
  for (const student of students) {
    const studentDeliveries = deliveries.filter((item) => item.studentId === student.id);
    const { submitted, late, pending } = studentSummary(studentDeliveries, practices);
    resum.querySelector(".resum").append(
      element("li", null, `${student.name} — Entregats: ${submitted} · Tardans: ${late} · Pendents: ${pending}`),
    );
  }
  for (const practice of practices) {
    const summary = practiceSummary(deliveries, practice, today, students.length);
    resum.querySelector(".resum").append(
      element("li", null, `${practice.title} — ${percentText(summary.percent)} · ${daysText(summary.daysRemaining)}`),
    );
  }

  const management = section("Gestió", element("p", "muted", "Encara no hi ha cap gestió disponible."));

  app.replaceChildren(
    ...feedback,
    gridSection,
    practiceSection,
    resum,
    management,
  );
}

// One delegated listener for the whole page: open the editor, cancel it or
// save the date. Anything that changes state re-renders from the response.
app.addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target || !app.contains(target) || !lastData) return;
  const { action, studentId, practiceId } = target.dataset;

  if (action === "edit") {
    editingCell = { studentId: Number(studentId), practiceId: Number(practiceId) };
    errorMessage = null;
    render(lastData);
    return;
  }
  if (action === "cancel") {
    editingCell = null;
    errorMessage = null;
    render(lastData);
    return;
  }
  if (action === "save") {
    const cell = target.closest("td");
    const date = cell?.querySelector(".editor-date")?.value ?? "";
    // Reject locally what the server would reject, with the same messages.
    const result = markDelivery(lastData, Number(studentId), Number(practiceId), date);
    if (!result.ok) {
      editingCell = null;
      errorMessage = result.error;
      render(lastData);
      return;
    }
    saveDelivery(Number(studentId), Number(practiceId), date);
  }
});

// Keyboard access: a pending cell also opens with Enter or Space.
app.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const cell = event.target.closest?.("td.editable");
  if (!cell) return;
  event.preventDefault();
  cell.click();
});

async function saveDelivery(studentId, practiceId, date) {
  try {
    const response = await fetch(
      `/api/deliveries/${studentId}/${practiceId}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ date }),
      },
    );
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error ?? `HTTP ${response.status}`);
    }
    editingCell = null;
    errorMessage = null;
    lastData = await response.json();
    render(lastData);
  } catch (error) {
    // The cell keeps its previous state and the error stays visible.
    editingCell = null;
    errorMessage = error.message;
    render(lastData);
  }
}

async function load() {
  app.replaceChildren(element("p", "muted", "Carregant dades…"));
  try {
    const response = await fetch("/api/data", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    lastData = await response.json();
    render(lastData);
  } catch {
    renderError("No s'han pogut carregar les dades del servidor.");
  }
}

load();
