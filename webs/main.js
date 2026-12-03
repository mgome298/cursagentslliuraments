// Page code: fetches /api/data and renders the grid, the practice summaries
// and the Resum section. Nothing here is editable or clickable (T01).

import { statusFor, studentSummary, practiceSummary, formatDate } from "./lliuraments.js";

const STATUS_LABELS = { "on-time": "Lliurat", late: "Tard", pending: "Pendent" };

const app = document.getElementById("app");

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
  const error = element("p", "error", message);
  app.replaceChildren(error);
}

function render(data) {
  const { practices, students, deliveries } = data;
  const today = new Date().toISOString().slice(0, 10);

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
      const status = statusFor(delivery, practice);
      const cell = element("td", `status ${status}`);
      cell.dataset.label = `${practice.title}: ${STATUS_LABELS[status]}`;
      cell.append(element("span", "badge", STATUS_LABELS[status]));
      if (delivery) cell.append(element("span", "date", formatDate(delivery.date)));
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
    gridSection,
    practiceSection,
    resum,
    management,
  );
}

async function load() {
  app.replaceChildren(element("p", "muted", "Carregant dades…"));
  try {
    const response = await fetch("/api/data", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    render(await response.json());
  } catch {
    renderError("No s'han pogut carregar les dades del servidor.");
  }
}

load();
