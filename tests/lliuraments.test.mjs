// Pure logic tests for webs/lliuraments.js.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  statusFor,
  studentSummary,
  practiceSummary,
  formatDate,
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
