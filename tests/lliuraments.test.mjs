// Pure logic tests for webs/lliuraments.js.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  statusFor,
  studentSummary,
  practiceSummary,
  formatDate,
  markDelivery,
  undoDelivery,
  addStudent,
  renameStudent,
  deleteStudent,
} from "../webs/lliuraments.js";

test("statusFor returns pending when there is no delivery", () => {
  assert.equal(statusFor(null, { dueDate: "2026-10-15" }), "pending");
  assert.equal(statusFor(undefined, { dueDate: "2026-10-15" }), "pending");
});

test("statusFor returns on-time on the due date itself", () => {
  assert.equal(statusFor({ date: "2026-10-15" }, { dueDate: "2026-10-15" }), "on-time");
  assert.equal(statusFor({ date: "2026-10-14" }, { dueDate: "2026-10-15" }), "on-time");
});

test("statusFor returns late the day after the due date", () => {
  assert.equal(statusFor({ date: "2026-10-16" }, { dueDate: "2026-10-15" }), "late");
});

test("studentSummary counts submitted, late and pending", () => {
  const practices = [
    { id: 1, title: "A", dueDate: "2026-10-15" },
    { id: 2, title: "B", dueDate: "2026-11-05" },
    { id: 3, title: "C", dueDate: "2026-12-15" },
  ];
  const deliveries = [
    { studentId: 1, practiceId: 1, date: "2026-10-15" }, // on time (due date)
    { studentId: 1, practiceId: 2, date: "2026-11-12" }, // late
  ];
  assert.deepEqual(studentSummary(deliveries, practices), { submitted: 2, late: 1, pending: 1 });
});

test("practiceSummary calculates the delivered percentage", () => {
  const practice = { id: 1, title: "A", dueDate: "2026-10-15" };
  const deliveries = [
    { studentId: 1, practiceId: 1, date: "2026-10-14" },
    { studentId: 2, practiceId: 1, date: "2026-10-21" },
    { studentId: 3, practiceId: 2, date: "2026-11-01" }, // another practice
  ];
  const summary = practiceSummary(deliveries, practice, "2026-11-01", 5);
  assert.equal(summary.percent, 40);
});

test("practiceSummary rounds the percentage to one decimal", () => {
  const practice = { id: 1, title: "A", dueDate: "2026-10-15" };
  const deliveries = [{ studentId: 1, practiceId: 1, date: "2026-10-14" }];
  assert.equal(practiceSummary(deliveries, practice, "2026-11-01", 3).percent, 33.3);
});

test("practiceSummary returns negative daysRemaining when overdue", () => {
  const practice = { id: 1, title: "A", dueDate: "2026-10-15" };
  const summary = practiceSummary([], practice, "2026-11-01", 5);
  assert.equal(summary.daysRemaining, -17);
});

test("practiceSummary returns zero daysRemaining when it is the due date", () => {
  const practice = { id: 1, title: "A", dueDate: "2026-10-15" };
  assert.equal(practiceSummary([], practice, "2026-10-15", 5).daysRemaining, 0);
});

test("formatDate converts ISO dates to DD/MM/YYYY", () => {
  assert.equal(formatDate("2026-02-20"), "20/02/2026");
});

// A small document with the same shape as data/lliuraments.json.
function makeData() {
  return {
    practices: [
      { id: 1, title: "Variables and Types", dueDate: "2026-10-15" },
      { id: 2, title: "Control Structures", dueDate: "2026-11-05" },
    ],
    students: [
      { id: 1, name: "Anna García", group: "2DAM" },
      { id: 2, name: "Marc Puig", group: "2DAM" },
    ],
    deliveries: [{ studentId: 1, practiceId: 1, date: "2026-10-14" }],
  };
}

test("markDelivery marks an unmarked pair and returns a new document", () => {
  const data = makeData();
  const result = markDelivery(data, 2, 2, "2026-11-20");
  assert.equal(result.ok, true);
  assert.equal(result.data.deliveries.length, 2);
  assert.deepEqual(result.data.deliveries.at(-1), { studentId: 2, practiceId: 2, date: "2026-11-20" });
});

test("markDelivery does not mutate the input document", () => {
  const data = makeData();
  const before = structuredClone(data);
  const result = markDelivery(data, 2, 2, "2026-11-20");
  assert.equal(result.ok, true);
  assert.notEqual(result.data, data);
  assert.notEqual(result.data.deliveries, data.deliveries);
  assert.deepEqual(data, before);
});

test("markDelivery rejects an already-marked pair with 409", () => {
  const data = makeData();
  const result = markDelivery(data, 1, 1, "2026-10-20");
  assert.equal(result.ok, false);
  assert.equal(result.status, 409);
  assert.equal(typeof result.error, "string");
});

test("markDelivery rejects an unknown student or practice with 404", () => {
  const data = makeData();
  const unknownStudent = markDelivery(data, 99, 1, "2026-10-20");
  assert.equal(unknownStudent.ok, false);
  assert.equal(unknownStudent.status, 404);
  assert.equal(typeof unknownStudent.error, "string");

  const unknownPractice = markDelivery(data, 1, 99, "2026-10-20");
  assert.equal(unknownPractice.ok, false);
  assert.equal(unknownPractice.status, 404);
});

test("markDelivery rejects a missing or malformed date with 400", () => {
  const data = makeData();
  for (const date of [undefined, "", "20-10-2026", "2026-13-01", "2026-02-30"]) {
    const result = markDelivery(data, 2, 2, date);
    assert.equal(result.ok, false, `date ${String(date)} must be rejected`);
    assert.equal(result.status, 400);
  }
});

test("undoDelivery removes the delivery and the pair becomes pending", () => {
  const data = makeData();
  const result = undoDelivery(data, 1, 1);
  assert.equal(result.ok, true);
  assert.equal(result.data.deliveries.length, 0);
  assert.equal(
    result.data.deliveries.some((item) => item.studentId === 1 && item.practiceId === 1),
    false,
  );
  // Status stays derived: the removed pair renders as Pendent again.
  const remaining = result.data.deliveries.find(
    (item) => item.studentId === 1 && item.practiceId === 1,
  );
  assert.equal(statusFor(remaining, data.practices[0]), "pending");
});

test("undoDelivery does not mutate the input document", () => {
  const data = makeData();
  const before = structuredClone(data);
  const result = undoDelivery(data, 1, 1);
  assert.equal(result.ok, true);
  assert.notEqual(result.data, data);
  assert.notEqual(result.data.deliveries, data.deliveries);
  assert.deepEqual(data, before);
});

test("undoDelivery rejects an unmarked pair and unknown ids with 404", () => {
  const data = makeData();
  const unmarked = undoDelivery(data, 2, 2);
  assert.equal(unmarked.ok, false);
  assert.equal(unmarked.status, 404);
  assert.equal(typeof unmarked.error, "string");

  const unknownStudent = undoDelivery(data, 99, 1);
  assert.equal(unknownStudent.ok, false);
  assert.equal(unknownStudent.status, 404);

  const unknownPractice = undoDelivery(data, 1, 99);
  assert.equal(unknownPractice.ok, false);
  assert.equal(unknownPractice.status, 404);
});

test("addStudent adds a student under the next auto id", () => {
  const data = makeData();
  const result = addStudent(data, "Nora Bosch", "2DAW");
  assert.equal(result.ok, true);
  assert.equal(result.data.students.length, 3);
  assert.deepEqual(result.data.students.at(-1), { id: 3, name: "Nora Bosch", group: "2DAW" });
});

test("addStudent does not mutate the input document", () => {
  const data = makeData();
  const before = structuredClone(data);
  const result = addStudent(data, "Nora Bosch", "2DAW");
  assert.equal(result.ok, true);
  assert.notEqual(result.data, data);
  assert.notEqual(result.data.students, data.students);
  assert.deepEqual(data, before);
});

test("addStudent trims the name and rejects a missing or blank one with 400", () => {
  const data = makeData();
  const trimmed = addStudent(data, "  Nova Alumna  ", " 2DAW ");
  assert.equal(trimmed.ok, true);
  assert.equal(trimmed.data.students.at(-1).name, "Nova Alumna");
  assert.equal(trimmed.data.students.at(-1).group, "2DAW");

  for (const name of [undefined, null, "", "   "]) {
    const result = addStudent(data, name, "2DAW");
    assert.equal(result.ok, false, `name ${String(name)} must be rejected`);
    assert.equal(result.status, 400);
    assert.equal(typeof result.error, "string");
  }
});

test("renameStudent replaces the name and the group", () => {
  const data = makeData();
  const result = renameStudent(data, 2, "Marc Puig Vila", "2DAW");
  assert.equal(result.ok, true);
  assert.deepEqual(
    result.data.students.find((item) => item.id === 2),
    { id: 2, name: "Marc Puig Vila", group: "2DAW" },
  );
  // The rest of the document is untouched and the input is not mutated.
  assert.deepEqual(result.data.students[0], { id: 1, name: "Anna García", group: "2DAM" });
  assert.deepEqual(data.students[1], { id: 2, name: "Marc Puig", group: "2DAM" });
});

test("renameStudent rejects a blank name with 400 and an unknown id with 404", () => {
  const data = makeData();
  for (const name of [undefined, "", "   "]) {
    const result = renameStudent(data, 2, name, "2DAM");
    assert.equal(result.ok, false);
    assert.equal(result.status, 400);
    assert.equal(typeof result.error, "string");
  }

  const unknown = renameStudent(data, 99, "Nom", "2DAM");
  assert.equal(unknown.ok, false);
  assert.equal(unknown.status, 404);
  assert.equal(typeof unknown.error, "string");
});

test("deleteStudent removes the student and all of their deliveries", () => {
  const data = makeData();
  const result = deleteStudent(data, 1);
  assert.equal(result.ok, true);
  assert.equal(result.data.students.length, 1);
  assert.equal(result.data.students.some((item) => item.id === 1), false);
  assert.equal(result.data.deliveries.some((item) => item.studentId === 1), false);
  // The input document is not mutated.
  assert.equal(data.students.length, 2);
  assert.equal(data.deliveries.length, 1);
});

test("deleteStudent rejects an unknown id with 404", () => {
  const data = makeData();
  const result = deleteStudent(data, 99);
  assert.equal(result.ok, false);
  assert.equal(result.status, 404);
  assert.equal(typeof result.error, "string");
});
