import test from "node:test";
import assert from "node:assert/strict";

import { addDelivery, isValidDate, listPending, removeDelivery } from "./server.js";

function createData() {
  return {
    practices: [
      { id: 1, title: "Variables and Types", dueDate: "2026-10-15" },
      { id: 2, title: "Control Structures", dueDate: "2026-11-05" }
    ],
    students: [
      { id: 1, name: "Anna García", group: "2DAM" },
      { id: 2, name: "Marc Puig", group: "2DAW" }
    ],
    deliveries: [
      { studentId: 1, practiceId: 1, date: "2026-10-14" }
    ]
  };
}

test("listPending returns every pending practice when no group is given", () => {
  const result = listPending(createData());

  assert.deepEqual(result, [
    {
      studentId: 1,
      name: "Anna García",
      group: "2DAM",
      pendingPractices: [
        { id: 2, title: "Control Structures", dueDate: "2026-11-05" }
      ]
    },
    {
      studentId: 2,
      name: "Marc Puig",
      group: "2DAW",
      pendingPractices: [
        { id: 1, title: "Variables and Types", dueDate: "2026-10-15" },
        { id: 2, title: "Control Structures", dueDate: "2026-11-05" }
      ]
    }
  ]);
});

test("listPending filters students by group", () => {
  const result = listPending(createData(), "2DAW");

  assert.deepEqual(result, [
    {
      studentId: 2,
      name: "Marc Puig",
      group: "2DAW",
      pendingPractices: [
        { id: 1, title: "Variables and Types", dueDate: "2026-10-15" },
        { id: 2, title: "Control Structures", dueDate: "2026-11-05" }
      ]
    }
  ]);
});

test("listPending returns an empty list for an unknown group", () => {
  assert.deepEqual(listPending(createData(), "1SMX"), []);
});

test("isValidDate accepts real calendar dates in YYYY-MM-DD format", () => {
  assert.equal(isValidDate("2024-02-29"), true);
  assert.equal(isValidDate("2026-12-31"), true);
});

test("isValidDate rejects malformed and impossible dates", () => {
  assert.equal(isValidDate("2026-2-01"), false);
  assert.equal(isValidDate("2026-13-01"), false);
  assert.equal(isValidDate("2025-02-29"), false);
  assert.equal(isValidDate("2026-04-31"), false);
  assert.equal(isValidDate("not-a-date"), false);
});

test("addDelivery appends a valid delivery", () => {
  const data = createData();
  const delivery = addDelivery(data, 2, 2, "2026-11-06");

  assert.deepEqual(delivery, {
    studentId: 2,
    practiceId: 2,
    date: "2026-11-06"
  });
  assert.deepEqual(data.deliveries.at(-1), delivery);
});

test("addDelivery rejects an unknown student without changing the data", () => {
  const data = createData();
  const before = structuredClone(data);

  assert.throws(
    () => addDelivery(data, 99, 1, "2026-11-06"),
    /Student with ID 99 does not exist\./
  );
  assert.deepEqual(data, before);
});

test("addDelivery rejects an unknown practice without changing the data", () => {
  const data = createData();
  const before = structuredClone(data);

  assert.throws(
    () => addDelivery(data, 1, 99, "2026-11-06"),
    /Practice with ID 99 does not exist\./
  );
  assert.deepEqual(data, before);
});

test("addDelivery rejects an invalid date without changing the data", () => {
  const data = createData();
  const before = structuredClone(data);

  assert.throws(
    () => addDelivery(data, 1, 2, "2025-02-29"),
    /Date must be a real calendar date in YYYY-MM-DD format\./
  );
  assert.deepEqual(data, before);
});

test("addDelivery rejects a duplicate delivery without changing the data", () => {
  const data = createData();
  const before = structuredClone(data);

  assert.throws(
    () => addDelivery(data, 1, 1, "2026-10-16"),
    /Student Anna García has already delivered practice Variables and Types\./
  );
  assert.deepEqual(data, before);
});

test("removeDelivery removes an existing delivery", () => {
  const data = createData();

  removeDelivery(data, 1, 1);

  assert.deepEqual(data.deliveries, []);
});

test("removeDelivery rejects a missing delivery without changing the data", () => {
  const data = createData();
  const before = structuredClone(data);

  assert.throws(
    () => removeDelivery(data, 1, 2),
    /Delivery for student ID 1 and practice ID 2 does not exist\./
  );
  assert.deepEqual(data, before);
});