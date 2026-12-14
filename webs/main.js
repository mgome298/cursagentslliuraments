// Page code: fetches /api/data and renders the grid, the practice summaries
// and the Resum section. A pending cell is editable: clicking it opens a date
// picker that saves through PUT /api/deliveries/... A marked cell is locked and
// only offers a "Desfés" button that asks for confirmation and then calls
// DELETE /api/deliveries/.... Both paths re-render from the server response,
// without a reload.

import {
  markDelivery,
  statusFor,
  studentSummary,
  practiceSummary,
  formatDate,
  filterStudentsByName,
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

// Id of the student whose row is being renamed (null when none) and the
// current values of the add-student form, kept so a re-render does not lose
// what the teacher typed.
let editingStudent = null;
let studentDraft = { name: "", group: "" };

// Id of the practice whose column header is being edited (null when none) and
// the current values of the add-practice form, likewise kept across renders.
let editingPractice = null;
let practiceDraft = { title: "", dueDate: "" };

// Current filter query for the students table (empty string = no filter).
let filterQuery = "";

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
  cell.dataset.label = `${practice.title}: ${STATUS_LABELS[status]}`;
  cell.tabIndex = 0;
  cell.setAttribute(
    "aria-label",
    `${student.name} — ${practice.title}: ${STATUS_LABELS[status]}. Per marcar el lliurament, prem Intro.`,
  );
  cell.append(element("span", "badge", STATUS_LABELS[status]));
  return cell;
}

// A marked cell is locked: status + date, nothing editable by clicking. The
// date is announced on hover (cell title) and on keyboard focus (button
// title); the only action is the text-only "Desfés" button.
function lockedCellContent(student, practice, delivery, status) {
  const dateText = formatDate(delivery.date);
  const cell = element("td", `status ${status} locked`);
  cell.dataset.label = `${practice.title}: ${STATUS_LABELS[status]}`;
  cell.title = dateText;
  cell.setAttribute(
    "aria-label",
    `${student.name} — ${practice.title}: ${STATUS_LABELS[status]}, ${dateText}.`,
  );

  const undo = element("button", "btn-text", "Desfés");
  undo.type = "button";
  undo.title = dateText;
  undo.dataset.action = "undo";
  undo.dataset.studentId = String(student.id);
  undo.dataset.practiceId = String(practice.id);

  cell.append(
    element("span", "badge", STATUS_LABELS[status]),
    element("span", "date", dateText),
    undo,
  );
  return cell;
}

// The name cell of a student row: the name plus the two small text-only
// actions "Canvia el nom" and "Elimina", on the same line.
function studentNameCell(student) {
  const cell = element("th", "student");
  cell.scope = "row";
  cell.append(element("span", "student-name", student.name));

  const actions = element("span", "student-actions");

  const rename = element("button", "btn-inline", "Canvia el nom");
  rename.type = "button";
  rename.dataset.action = "rename-student";
  rename.dataset.studentId = String(student.id);

  const remove = element("button", "btn-inline danger", "Elimina");
  remove.type = "button";
  remove.dataset.action = "delete-student";
  remove.dataset.studentId = String(student.id);

  actions.append(rename, remove);
  cell.append(actions);
  return cell;
}

// The name cell in rename mode: a labelled text input plus "Desa" and
// "Cancel·la".
function renamingNameCell(student) {
  const cell = element("th", "student editing");
  cell.scope = "row";

  const label = element("label", "editor-label", "Nom de l'alumne");
  const input = element("input", "editor-text");
  input.type = "text";
  input.value = student.name;
  label.htmlFor = input.id = `name-${student.id}`;

  const save = element("button", "btn", "Desa");
  save.type = "button";
  save.dataset.action = "save-student";
  save.dataset.studentId = String(student.id);

  const cancel = element("button", "btn-inline", "Cancel·la");
  cancel.type = "button";
  cancel.dataset.action = "cancel-rename";
  cancel.dataset.studentId = String(student.id);

  cell.append(label, input, save, cancel);
  return cell;
}

// The add-student form of the Gestió section.
function addStudentForm() {
  const form = element("form", "student-form");
  form.dataset.action = "add-student";
  form.noValidate = true;

  const nameField = element("div", "field");
  const nameLabel = element("label", "field-label", "Nom de l'alumne");
  const nameInput = element("input", "field-input");
  nameInput.type = "text";
  nameInput.value = studentDraft.name;
  nameLabel.htmlFor = nameInput.id = "student-name";
  nameField.append(nameLabel, nameInput);

  const groupField = element("div", "field");
  const groupLabel = element("label", "field-label", "Grup");
  const groupInput = element("input", "field-input");
  groupInput.type = "text";
  groupInput.value = studentDraft.group;
  groupLabel.htmlFor = groupInput.id = "student-group";
  groupField.append(groupLabel, groupInput);

  const submit = element("button", "btn", "Afegeix alumne");
  submit.type = "submit";

  form.append(nameField, groupField, submit);
  return form;
}

// A practice column header: the title, then the due date, the days remaining
// and the two small text-only actions "Edita" and "Elimina", on lines of
// small text below the title.
function practiceHeaderCell(practice, daysRemaining) {
  const cell = element("th", "practice-col");
  cell.scope = "col";
  cell.append(element("span", "col-title", practice.title));

  const actions = element("span", "col-actions");
  const edit = element("button", "btn-inline", "Edita");
  edit.type = "button";
  edit.dataset.action = "edit-practice";
  edit.dataset.practiceId = String(practice.id);

  const remove = element("button", "btn-inline danger", "Elimina");
  remove.type = "button";
  remove.dataset.action = "delete-practice";
  remove.dataset.practiceId = String(practice.id);

  actions.append(edit, remove);

  const meta = element("span", "col-meta");
  meta.append(
    element("span", "col-date", formatDate(practice.dueDate)),
    element("span", "col-days", daysText(daysRemaining)),
    actions,
  );
  cell.append(meta);
  return cell;
}

// The practice column header in edit mode: a labelled title input, a labelled
// due-date input plus "Desa" and "Cancel·la".
function editingPracticeHeaderCell(practice) {
  const cell = element("th", "practice-col editing");
  cell.scope = "col";

  const titleLabel = element("label", "editor-label", "Títol de la pràctica");
  const titleInput = element("input", "editor-text");
  titleInput.type = "text";
  titleInput.value = practice.title;
  titleLabel.htmlFor = titleInput.id = `practice-title-${practice.id}`;

  const dateLabel = element("label", "editor-label", "Data de lliurament");
  const dateInput = element("input", "editor-date");
  dateInput.type = "date";
  dateInput.value = practice.dueDate;
  dateLabel.htmlFor = dateInput.id = `practice-date-${practice.id}`;

  const save = element("button", "btn", "Desa");
  save.type = "button";
  save.dataset.action = "save-practice";
  save.dataset.practiceId = String(practice.id);

  const cancel = element("button", "btn-inline", "Cancel·la");
  cancel.type = "button";
  cancel.dataset.action = "cancel-practice";
  cancel.dataset.practiceId = String(practice.id);

  cell.append(titleLabel, titleInput, dateLabel, dateInput, save, cancel);
  return cell;
}

// The add-practice form of the Gestió section, after the student form.
function addPracticeForm() {
  const form = element("form", "practice-form");
  form.dataset.action = "add-practice";
  form.noValidate = true;

  const titleField = element("div", "field");
  const titleLabel = element("label", "field-label", "Títol de la pràctica");
  const titleInput = element("input", "field-input");
  titleInput.type = "text";
  titleInput.value = practiceDraft.title;
  titleLabel.htmlFor = titleInput.id = "practice-title";
  titleField.append(titleLabel, titleInput);

  const dateField = element("div", "field");
  const dateLabel = element("label", "field-label", "Data de lliurament");
  const dateInput = element("input", "field-input");
  dateInput.type = "date";
  dateInput.value = practiceDraft.dueDate;
  dateLabel.htmlFor = dateInput.id = "practice-due-date";
  dateField.append(dateLabel, dateInput);

  const submit = element("button", "btn", "Afegeix pràctica");
  submit.type = "submit";

  form.append(titleField, dateField, submit);
  return form;
}

function render(data) {
  const { practices, students, deliveries } = data;
  const today = new Date().toISOString().slice(0, 10);

  // The rows the grid shows: filtered by name, view-only. The summaries and
  // the Resum section keep using every student.
  const visibleStudents = filterStudentsByName(students, filterQuery);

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
    const { daysRemaining } = practiceSummary(
      deliveries,
      practice,
      today,
      students.length,
    );
    headRow.append(
      editingPractice === practice.id
        ? editingPracticeHeaderCell(practice)
        : practiceHeaderCell(practice, daysRemaining),
    );
  }
  const head = element("thead");
  head.append(headRow);

  const body = element("tbody");
  for (const student of visibleStudents) {
    const row = element("tr");
    const nameCell = editingStudent === student.id
      ? renamingNameCell(student)
      : studentNameCell(student);
    const groupCell = element("td", "group", student.group);
    groupCell.dataset.label = "Grup";
    groupCell.setAttribute("aria-label", student.group ? `Grup: ${student.group}` : "Grup");
    row.append(nameCell, groupCell);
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
        cell.setAttribute(
          "aria-label",
          `${student.name} — ${practice.title}: ${STATUS_LABELS[status]}.`,
        );
        cell.append(...editingCellContent(student, practice, today));
      } else if (!delivery) {
        cell = pendingCellContent(student, practice, status);
      } else {
        cell = lockedCellContent(student, practice, delivery, status);
      }
      row.append(cell);
    }
    body.append(row);
  }
  table.append(head, body);
  // Filter bar: a text input that filters the grid rows by student name.
  const filterBar = element("div", "filter-bar");
  const filterLabel = element("label", "field-label", "Cerca d'alumnes");
  const filterInput = element("input", "field-input");
  filterInput.type = "text";
  filterInput.value = filterQuery;
  filterInput.id = "student-filter";
  filterInput.placeholder = "Nom de l'alumne…";
  filterLabel.htmlFor = filterInput.id;
  filterBar.append(filterLabel, filterInput);

  // With no students there is nothing to show in the grid, so the section
  // explains how to start instead of leaving a bare header behind. A filter
  // that matches nothing gets its own message.
  const gridBody = element("div");
  gridBody.append(filterBar);
  if (students.length === 0) {
    gridBody.append(
      element("p", "muted", "Encara no hi ha cap alumne. Afegeix-ne un al formulari de la secció Gestió."),
    );
  } else if (visibleStudents.length === 0) {
    gridBody.append(
      element("p", "muted", "Cap alumne coincideix amb el filtre"),
    );
  } else {
    const wrap = element("div", "table-wrap");
    wrap.append(table);
    gridBody.append(wrap);
  }
  const gridSection = section("Avaluació contínua", gridBody);

  // One card per practice with its own heading and summary.
  const practiceSection = element("section", "card");
  practiceSection.append(element("h2", null, "Resum de pràctiques"));
  if (practices.length === 0) {
    practiceSection.append(
      element("p", "muted", "Encara no hi ha cap pràctica. Afegeix-ne una al formulari de la secció Gestió."),
    );
  }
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
  if (students.length === 0 && practices.length === 0) {
    resum.querySelector(".resum").append(
      element("li", "muted", "Encara no hi ha dades per resumir."),
    );
  }

  const forms = element("div", "forms");
  forms.append(addStudentForm(), addPracticeForm());
  const management = section("Gestió", forms);

  app.replaceChildren(
    ...feedback,
    gridSection,
    practiceSection,
    resum,
    management,
  );

  // Keyboard flow: when an editor opens, the caret goes to its first field, so
  // Tab keeps moving forward from where the teacher was.
  focusOpenEditor();
}

// Focus the input of the editor that the last render opened (if any). The
// editors are re-created on every render, so the focus must be restored here.
function focusOpenEditor() {
  let id = null;
  if (editingStudent !== null) {
    id = `name-${editingStudent}`;
  } else if (editingPractice !== null) {
    id = `practice-title-${editingPractice}`;
  } else if (editingCell) {
    id = `date-${editingCell.studentId}-${editingCell.practiceId}`;
  }
  if (!id) return;
  app.querySelector(`#${id}`)?.focus();
}

// One delegated listener for the whole page: open the editor, cancel it, save
// the date, or undo a locked delivery after a confirmation. Anything that
// changes state re-renders from the response.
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
  if (action === "rename-student") {
    editingCell = null;
    editingStudent = Number(studentId);
    errorMessage = null;
    render(lastData);
    return;
  }
  if (action === "cancel-rename") {
    editingStudent = null;
    errorMessage = null;
    render(lastData);
    return;
  }
  if (action === "edit-practice") {
    editingCell = null;
    editingPractice = Number(practiceId);
    errorMessage = null;
    render(lastData);
    return;
  }
  if (action === "cancel-practice") {
    editingPractice = null;
    errorMessage = null;
    render(lastData);
    return;
  }
  if (action === "save-practice") {
    const cell = target.closest("th");
    const title = cell?.querySelector(".editor-text")?.value ?? "";
    const dueDate = cell?.querySelector(".editor-date")?.value ?? "";
    // The server validates the title and the date; a rejection shows its
    // message and the header keeps the practice as it was.
    updatePracticeOnServer(Number(practiceId), title, dueDate);
    return;
  }
  if (action === "delete-practice") {
    const practice = lastData.practices.find((item) => item.id === Number(practiceId));
    if (!practice) return;
    const confirmed = window.confirm(
      `Vols eliminar la pràctica ${practice.title} i tots els seus lliuraments?`,
    );
    // Cancelling the dialog changes nothing.
    if (!confirmed) return;
    deletePracticeOnServer(Number(practiceId));
    return;
  }
  if (action === "save-student") {
    const student = lastData.students.find((item) => item.id === Number(studentId));
    if (!student) return;
    const name = target.closest("th")?.querySelector(".editor-text")?.value ?? "";
    if (!name.trim()) {
      errorMessage = "El nom de l'alumne no pot estar buit.";
      render(lastData);
      return;
    }
    renameStudentOnServer(Number(studentId), name, student.group);
    return;
  }
  if (action === "delete-student") {
    const student = lastData.students.find((item) => item.id === Number(studentId));
    if (!student) return;
    const confirmed = window.confirm(
      `Vols eliminar l'alumne ${student.name} i tots els seus lliuraments?`,
    );
    // Cancelling the dialog changes nothing.
    if (!confirmed) return;
    deleteStudentOnServer(Number(studentId));
    return;
  }
  if (action === "undo") {
    const delivery = lastData.deliveries.find(
      (item) => item.studentId === Number(studentId) && item.practiceId === Number(practiceId),
    );
    if (!delivery) return;
    const confirmed = window.confirm(
      `Vols desfer el lliurament del ${formatDate(delivery.date)}?`,
    );
    // Cancelling the dialog changes nothing.
    if (!confirmed) return;
    undoDeliveryOnServer(Number(studentId), Number(practiceId));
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

// The add-student and add-practice forms save through the API and re-render
// from the response, without a reload.
app.addEventListener("submit", (event) => {
  const form = event.target.closest?.("form[data-action]");
  if (!form || !lastData) return;
  event.preventDefault();

  if (form.dataset.action === "add-student") {
    const name = form.querySelector("#student-name")?.value ?? "";
    const group = form.querySelector("#student-group")?.value ?? "";
    studentDraft = { name, group };
    if (!name.trim()) {
      errorMessage = "El nom de l'alumne no pot estar buit.";
      render(lastData);
      return;
    }
    createStudent(name, group);
    return;
  }

  if (form.dataset.action === "add-practice") {
    const title = form.querySelector("#practice-title")?.value ?? "";
    const dueDate = form.querySelector("#practice-due-date")?.value ?? "";
    practiceDraft = { title, dueDate };
    createPractice(title, dueDate);
  }
});

// Keep what the teacher typed in the add forms, so re-renders do not lose it.
// The filter input re-renders the grid live and keeps its own focus.
app.addEventListener("input", (event) => {
  if (event.target.id === "student-filter") {
    filterQuery = event.target.value;
    render(lastData);
    // Restore focus to the filter input after the re-render, with the caret
    // at the end so typing continues where the teacher left it.
    const input = app.querySelector("#student-filter");
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
    return;
  }
  if (event.target.id === "student-name") studentDraft.name = event.target.value;
  if (event.target.id === "student-group") studentDraft.group = event.target.value;
  if (event.target.id === "practice-title") practiceDraft.title = event.target.value;
  if (event.target.id === "practice-due-date") practiceDraft.dueDate = event.target.value;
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

async function undoDeliveryOnServer(studentId, practiceId) {
  try {
    const response = await fetch(`/api/deliveries/${studentId}/${practiceId}`, {
      method: "DELETE",
      cache: "no-store",
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      throw new Error(body.error ?? `HTTP ${response.status}`);
    }
    editingCell = null;
    errorMessage = null;
    lastData = await response.json();
    render(lastData);
  } catch (error) {
    // The cell keeps its marked state and the error stays visible.
    errorMessage = error.message;
    render(lastData);
  }
}

// Send a write request and return the updated document. An error answer
// becomes an Error with the server message; no answer at all becomes a
// Catalan message. On failure nothing changes on the page.
async function sendWriteRequest(url, options = {}) {
  let response;
  try {
    response = await fetch(url, { cache: "no-store", ...options });
  } catch {
    throw new Error("No s'ha pogut contactar amb el servidor.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `El servidor ha respost amb HTTP ${response.status}.`);
  }
  return response.json();
}

async function createStudent(name, group) {
  try {
    lastData = await sendWriteRequest("/api/students", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, group }),
    });
    studentDraft = { name: "", group: "" };
    errorMessage = null;
    render(lastData);
  } catch (error) {
    // The table keeps its previous state and the error stays visible.
    errorMessage = error.message;
    render(lastData);
  }
}

async function renameStudentOnServer(studentId, name, group) {
  try {
    lastData = await sendWriteRequest(`/api/students/${studentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, group }),
    });
    editingStudent = null;
    errorMessage = null;
    render(lastData);
  } catch (error) {
    // The row keeps its previous name and the error stays visible.
    editingStudent = null;
    errorMessage = error.message;
    render(lastData);
  }
}

async function deleteStudentOnServer(studentId) {
  try {
    lastData = await sendWriteRequest(`/api/students/${studentId}`, { method: "DELETE" });
    editingStudent = null;
    errorMessage = null;
    render(lastData);
  } catch (error) {
    // The row stays in the table and the error stays visible.
    errorMessage = error.message;
    render(lastData);
  }
}

async function createPractice(title, dueDate) {
  try {
    lastData = await sendWriteRequest("/api/practices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, dueDate }),
    });
    practiceDraft = { title: "", dueDate: "" };
    errorMessage = null;
    render(lastData);
  } catch (error) {
    // The table keeps its previous state and the error stays visible.
    errorMessage = error.message;
    render(lastData);
  }
}

async function updatePracticeOnServer(practiceId, title, dueDate) {
  try {
    lastData = await sendWriteRequest(`/api/practices/${practiceId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, dueDate }),
    });
    editingPractice = null;
    errorMessage = null;
    render(lastData);
  } catch (error) {
    // The header keeps its previous state and the error stays visible.
    editingPractice = null;
    errorMessage = error.message;
    render(lastData);
  }
}

async function deletePracticeOnServer(practiceId) {
  try {
    lastData = await sendWriteRequest(`/api/practices/${practiceId}`, { method: "DELETE" });
    editingPractice = null;
    editingCell = null;
    errorMessage = null;
    render(lastData);
  } catch (error) {
    // The column stays in the table and the error stays visible.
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
