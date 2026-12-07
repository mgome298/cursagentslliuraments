// API tests: the server runs on port 0 against a temporary copy of the
// data, so no test ever touches data/lliuraments.json.

import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createServer } from "../server.js";
import { statusFor } from "../webs/lliuraments.js";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

async function startTestServer() {
  const dir = await mkdtemp(path.join(os.tmpdir(), "lliuraments-test-"));
  const dataFile = path.join(dir, "lliuraments.json");
  await copyFile(path.join(ROOT, "data", "lliuraments.json"), dataFile);
  const server = createServer(dataFile);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    dataFile,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      await rm(dir, { recursive: true, force: true });
    },
  };
}

test("GET /api/data returns the whole document read from disk", async () => {
  const app = await startTestServer();
  try {
    const response = await fetch(`${app.base}/api/data`, { cache: "no-store" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/json/);
    const document = await response.json();
    assert.deepEqual(Object.keys(document).sort(), ["deliveries", "practices", "students"]);
    assert.equal(document.students.length, 5);
    assert.equal(document.practices.length, 3);
    assert.equal(document.deliveries.length, 11);
  } finally {
    await app.close();
  }
});

test("GET /api/data re-reads the file on every request (no cache)", async () => {
  const app = await startTestServer();
  try {
    const first = await fetch(`${app.base}/api/data`);
    assert.equal((await first.json()).students.length, 5);

    // Only the temporary copy is modified; data/lliuraments.json stays intact.
    const raw = JSON.parse(await readFile(app.dataFile, "utf8"));
    raw.students = raw.students.slice(0, 1);
    await writeFile(app.dataFile, JSON.stringify(raw));

    const second = await fetch(`${app.base}/api/data`);
    assert.equal((await second.json()).students.length, 1);
  } finally {
    await app.close();
  }
});

test("GET / serves the page as HTML", async () => {
  const app = await startTestServer();
  try {
    const response = await fetch(`${app.base}/`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /^text\/html/);
    assert.match(await response.text(), /<main[^>]*id="app"/);
  } finally {
    await app.close();
  }
});

test("static assets are served with the right Content-Type", async () => {
  const app = await startTestServer();
  try {
    const styles = await fetch(`${app.base}/styles.css`);
    assert.equal(styles.status, 200);
    assert.match(styles.headers.get("content-type"), /^text\/css/);

    const main = await fetch(`${app.base}/main.js`);
    assert.equal(main.status, 200);
    assert.match(main.headers.get("content-type"), /text\/javascript/);

    const logic = await fetch(`${app.base}/lliuraments.js`);
    assert.equal(logic.status, 200);
    assert.match(logic.headers.get("content-type"), /text\/javascript/);
  } finally {
    await app.close();
  }
});

test("unknown /api paths answer 404 with a JSON error", async () => {
  const app = await startTestServer();
  try {
    const response = await fetch(`${app.base}/api/nothing`);
    assert.equal(response.status, 404);
    assert.match(response.headers.get("content-type"), /application\/json/);
    const body = await response.json();
    assert.equal(typeof body.error, "string");
  } finally {
    await app.close();
  }
});

test("path traversal outside webs/ answers 404", async () => {
  const app = await startTestServer();
  try {
    // fetch normalises /../package.json to /package.json before sending it.
    const normalised = await fetch(`${app.base}/../package.json`);
    assert.equal(normalised.status, 404);
    assert.match(normalised.headers.get("content-type"), /application\/json/);

    // Encoded traversal reaches the server unchanged and must also be blocked.
    const encoded = await fetch(`${app.base}/%2e%2e/%2e%2e/package.json`);
    assert.equal(encoded.status, 404);
    assert.match(encoded.headers.get("content-type"), /application\/json/);
  } finally {
    await app.close();
  }
});

function putDelivery(app, studentId, practiceId, body) {
  return fetch(`${app.base}/api/deliveries/${studentId}/${practiceId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function deleteDelivery(app, studentId, practiceId) {
  // No body: the pair in the URL identifies the delivery to undo.
  return fetch(`${app.base}/api/deliveries/${studentId}/${practiceId}`, {
    method: "DELETE",
    cache: "no-store",
  });
}

test("PUT /api/deliveries/:studentId/:practiceId saves and answers the full document", async () => {
  const app = await startTestServer();
  try {
    const response = await putDelivery(app, 4, 3, { date: "2026-12-01" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/json/);

    const document = await response.json();
    assert.deepEqual(Object.keys(document).sort(), ["deliveries", "practices", "students"]);
    assert.equal(document.students.length, 5);
    assert.equal(document.practices.length, 3);
    assert.equal(document.deliveries.length, 12);
    assert.ok(document.deliveries.some((d) => d.studentId === 4 && d.practiceId === 3 && d.date === "2026-12-01"));

    // The saved file and a later GET /api/data see the new delivery too.
    const saved = JSON.parse(await readFile(app.dataFile, "utf8"));
    assert.equal(saved.deliveries.length, 12);
    const again = await fetch(`${app.base}/api/data`, { cache: "no-store" });
    assert.equal((await again.json()).deliveries.length, 12);
  } finally {
    await app.close();
  }
});

test("PUT with a malformed body or an invalid date answers 400 and changes nothing", async () => {
  const app = await startTestServer();
  try {
    const before = await readFile(app.dataFile, "utf8");

    for (const body of ["no-es-json", '{"date": "20/12/2026"}', '{"date": "2026-13-45"}', "{}"]) {
      const response = await putDelivery(app, 4, 3, body);
      assert.equal(response.status, 400, `body ${body} must answer 400`);
      assert.match(response.headers.get("content-type"), /application\/json/);
      const error = await response.json();
      assert.equal(typeof error.error, "string");
    }

    // No failed request touched the data file.
    assert.equal(await readFile(app.dataFile, "utf8"), before);
  } finally {
    await app.close();
  }
});

test("PUT with an unknown student or practice answers 404", async () => {
  const app = await startTestServer();
  try {
    for (const [studentId, practiceId] of [[99, 1], [1, 99]]) {
      const response = await putDelivery(app, studentId, practiceId, { date: "2026-12-01" });
      assert.equal(response.status, 404);
      assert.match(response.headers.get("content-type"), /application\/json/);
      const error = await response.json();
      assert.equal(typeof error.error, "string");
    }
  } finally {
    await app.close();
  }
});

test("PUT on a pair that already has a delivery answers 409", async () => {
  const app = await startTestServer();
  try {
    // (1, 1) already has a delivery in the fixture data…
    const already = await putDelivery(app, 1, 1, { date: "2026-10-20" });
    assert.equal(already.status, 409);
    assert.equal(typeof (await already.json()).error, "string");

    // …and a second PUT on a free pair is rejected the same way.
    assert.equal((await putDelivery(app, 4, 3, { date: "2026-12-01" })).status, 200);
    const second = await putDelivery(app, 4, 3, { date: "2026-12-02" });
    assert.equal(second.status, 409);
    assert.equal(typeof (await second.json()).error, "string");
  } finally {
    await app.close();
  }
});

test("DELETE /api/deliveries/:studentId/:practiceId removes the entry and answers the full document", async () => {
  const app = await startTestServer();
  try {
    const response = await deleteDelivery(app, 1, 1);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/json/);

    const document = await response.json();
    assert.deepEqual(Object.keys(document).sort(), ["deliveries", "practices", "students"]);
    assert.equal(document.students.length, 5);
    assert.equal(document.practices.length, 3);
    assert.equal(document.deliveries.length, 10);
    assert.equal(
      document.deliveries.some((d) => d.studentId === 1 && d.practiceId === 1),
      false,
    );

    // The saved file no longer has the entry either, so the pair is pending.
    const saved = JSON.parse(await readFile(app.dataFile, "utf8"));
    assert.equal(saved.deliveries.length, 10);
    assert.equal(
      saved.deliveries.some((d) => d.studentId === 1 && d.practiceId === 1),
      false,
    );

    // Undone pair can be marked again through the normal PUT path.
    const again = await putDelivery(app, 1, 1, { date: "2026-10-14" });
    assert.equal(again.status, 200);
    assert.equal((await again.json()).deliveries.length, 11);
  } finally {
    await app.close();
  }
});

test("DELETE for an unmarked pair or unknown ids answers 404 and changes nothing", async () => {
  const app = await startTestServer();
  try {
    const before = await readFile(app.dataFile, "utf8");

    // (2, 3) has no delivery in the fixture data; 99 is an unknown id.
    for (const [studentId, practiceId] of [[2, 3], [99, 1], [1, 99]]) {
      const response = await deleteDelivery(app, studentId, practiceId);
      assert.equal(response.status, 404, `(${studentId}, ${practiceId}) must answer 404`);
      assert.match(response.headers.get("content-type"), /application\/json/);
      const body = await response.json();
      assert.equal(typeof body.error, "string");
    }

    assert.equal(await readFile(app.dataFile, "utf8"), before);
  } finally {
    await app.close();
  }
});

test("PUT on a locked pair answers 409 and changes nothing", async () => {
  const app = await startTestServer();
  try {
    const before = await readFile(app.dataFile, "utf8");

    const response = await putDelivery(app, 1, 1, { date: "2026-10-20" });
    assert.equal(response.status, 409);
    assert.match(response.headers.get("content-type"), /application\/json/);
    assert.equal(typeof (await response.json()).error, "string");

    assert.equal(await readFile(app.dataFile, "utf8"), before);
  } finally {
    await app.close();
  }
});

test("no test modifies data/lliuraments.json", async () => {
  const app = await startTestServer();
  try {
    const original = await readFile(path.join(ROOT, "data", "lliuraments.json"), "utf8");
    await putDelivery(app, 4, 3, { date: "2026-12-01" });
    await deleteDelivery(app, 1, 1);
    // The temporary copy moved, the original file did not.
    assert.equal(await readFile(app.dataFile, "utf8") !== original, true);
    assert.equal(await readFile(path.join(ROOT, "data", "lliuraments.json"), "utf8"), original);
  } finally {
    await app.close();
  }
});

function postStudent(app, body) {
  return fetch(`${app.base}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function putStudent(app, studentId, body) {
  return fetch(`${app.base}/api/students/${studentId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function deleteStudent(app, studentId) {
  // No body: the id in the URL identifies the student to remove.
  return fetch(`${app.base}/api/students/${studentId}`, {
    method: "DELETE",
    cache: "no-store",
  });
}

test("POST /api/students adds a student with the next id and answers the full document", async () => {
  const app = await startTestServer();
  try {
    const response = await postStudent(app, { name: "Nora Bosch", group: "2DAW" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/json/);

    const document = await response.json();
    assert.deepEqual(Object.keys(document).sort(), ["deliveries", "practices", "students"]);
    assert.equal(document.students.length, 6);
    assert.equal(document.practices.length, 3);
    assert.equal(document.deliveries.length, 11);
    assert.deepEqual(document.students.at(-1), { id: 6, name: "Nora Bosch", group: "2DAW" });

    // The saved file and a later GET /api/data see the new student too.
    const saved = JSON.parse(await readFile(app.dataFile, "utf8"));
    assert.deepEqual(saved.students.at(-1), { id: 6, name: "Nora Bosch", group: "2DAW" });
    const again = await fetch(`${app.base}/api/data`, { cache: "no-store" });
    assert.equal((await again.json()).students.length, 6);
  } finally {
    await app.close();
  }
});

test("POST /api/students with a missing or blank name answers 400 and changes nothing", async () => {
  const app = await startTestServer();
  try {
    const before = await readFile(app.dataFile, "utf8");

    for (const body of ["{}", '{"group": "2DAW"}', '{"name": ""}', '{"name": "   "}', "no-es-json"]) {
      const response = await postStudent(app, body);
      assert.equal(response.status, 400, `body ${body} must answer 400`);
      assert.match(response.headers.get("content-type"), /application\/json/);
      const error = await response.json();
      assert.equal(typeof error.error, "string");
    }

    assert.equal(await readFile(app.dataFile, "utf8"), before);
  } finally {
    await app.close();
  }
});

test("PUT /api/students/:id renames the student and answers the full document", async () => {
  const app = await startTestServer();
  try {
    const response = await putStudent(app, 4, { name: "Iván Soto Gil", group: "2DAW" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/json/);

    const document = await response.json();
    assert.deepEqual(Object.keys(document).sort(), ["deliveries", "practices", "students"]);
    assert.equal(document.students.length, 5);
    assert.deepEqual(
      document.students.find((student) => student.id === 4),
      { id: 4, name: "Iván Soto Gil", group: "2DAW" },
    );

    const saved = JSON.parse(await readFile(app.dataFile, "utf8"));
    assert.equal(saved.students.find((student) => student.id === 4).name, "Iván Soto Gil");
  } finally {
    await app.close();
  }
});

test("PUT /api/students/:id with a blank name answers 400 and an unknown id 404, changing nothing", async () => {
  const app = await startTestServer();
  try {
    const before = await readFile(app.dataFile, "utf8");

    for (const body of ["{}", '{"name": "   "}', '{"name": ""}']) {
      const response = await putStudent(app, 4, body);
      assert.equal(response.status, 400, `body ${body} must answer 400`);
      assert.equal(typeof (await response.json()).error, "string");
    }

    const unknown = await putStudent(app, 99, { name: "Ningú", group: "2DAM" });
    assert.equal(unknown.status, 404);
    assert.equal(typeof (await unknown.json()).error, "string");

    assert.equal(await readFile(app.dataFile, "utf8"), before);
  } finally {
    await app.close();
  }
});

test("DELETE /api/students/:id removes the student and every one of their deliveries", async () => {
  const app = await startTestServer();
  try {
    const response = await deleteStudent(app, 1);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/json/);

    const document = await response.json();
    assert.deepEqual(Object.keys(document).sort(), ["deliveries", "practices", "students"]);
    assert.equal(document.students.length, 4);
    assert.equal(document.students.some((student) => student.id === 1), false);
    // Student 1 had three deliveries: the 11-fixture list drops to 8.
    assert.equal(document.deliveries.length, 8);
    assert.equal(document.deliveries.some((item) => item.studentId === 1), false);

    // Neither the response nor the temporary file keeps a delivery of student 1.
    const saved = JSON.parse(await readFile(app.dataFile, "utf8"));
    assert.equal(saved.students.some((student) => student.id === 1), false);
    assert.equal(saved.deliveries.some((item) => item.studentId === 1), false);
  } finally {
    await app.close();
  }
});

test("DELETE /api/students/:id with an unknown id answers 404 and changes nothing", async () => {
  const app = await startTestServer();
  try {
    const before = await readFile(app.dataFile, "utf8");

    const response = await deleteStudent(app, 99);
    assert.equal(response.status, 404);
    assert.match(response.headers.get("content-type"), /application\/json/);
    assert.equal(typeof (await response.json()).error, "string");

    assert.equal(await readFile(app.dataFile, "utf8"), before);
  } finally {
    await app.close();
  }
});

test("the student routes never modify data/lliuraments.json", async () => {
  const app = await startTestServer();
  try {
    const original = await readFile(path.join(ROOT, "data", "lliuraments.json"), "utf8");

    await postStudent(app, { name: "Nova Alumna", group: "2DAW" });
    await putStudent(app, 4, { name: "Iván Soto Gil", group: "2DAW" });
    await deleteStudent(app, 1);

    // The temporary copy moved, the original file did not.
    assert.equal(await readFile(app.dataFile, "utf8") !== original, true);
    assert.equal(await readFile(path.join(ROOT, "data", "lliuraments.json"), "utf8"), original);
  } finally {
    await app.close();
  }
});

function postPractice(app, body) {
  return fetch(`${app.base}/api/practices`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function putPractice(app, practiceId, body) {
  return fetch(`${app.base}/api/practices/${practiceId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function deletePractice(app, practiceId) {
  // No body: the id in the URL identifies the practice to remove.
  return fetch(`${app.base}/api/practices/${practiceId}`, {
    method: "DELETE",
    cache: "no-store",
  });
}

test("POST /api/practices adds a practice with the next id and answers the full document", async () => {
  const app = await startTestServer();
  try {
    const response = await postPractice(app, { title: "Arrays", dueDate: "2026-12-20" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/json/);

    const document = await response.json();
    assert.deepEqual(Object.keys(document).sort(), ["deliveries", "practices", "students"]);
    assert.equal(document.practices.length, 4);
    assert.equal(document.students.length, 5);
    assert.equal(document.deliveries.length, 11);
    assert.deepEqual(document.practices.at(-1), { id: 4, title: "Arrays", dueDate: "2026-12-20" });

    // The saved file and a later GET /api/data see the new practice too.
    const saved = JSON.parse(await readFile(app.dataFile, "utf8"));
    assert.deepEqual(saved.practices.at(-1), { id: 4, title: "Arrays", dueDate: "2026-12-20" });
    const again = await fetch(`${app.base}/api/data`, { cache: "no-store" });
    assert.equal((await again.json()).practices.length, 4);
  } finally {
    await app.close();
  }
});

test("POST /api/practices with a blank title or a bad dueDate answers 400 and changes nothing", async () => {
  const app = await startTestServer();
  try {
    const before = await readFile(app.dataFile, "utf8");

    const bodies = [
      "{}",
      '{"dueDate": "2026-12-20"}',
      '{"title": "", "dueDate": "2026-12-20"}',
      '{"title": "   ", "dueDate": "2026-12-20"}',
      '{"title": "Arrays"}',
      '{"title": "Arrays", "dueDate": "20/12/2026"}',
      '{"title": "Arrays", "dueDate": "2026-02-30"}',
      "no-es-json",
    ];
    for (const body of bodies) {
      const response = await postPractice(app, body);
      assert.equal(response.status, 400, `body ${body} must answer 400`);
      assert.match(response.headers.get("content-type"), /application\/json/);
      const error = await response.json();
      assert.equal(typeof error.error, "string");
    }

    assert.equal(await readFile(app.dataFile, "utf8"), before);
  } finally {
    await app.close();
  }
});

test("PUT /api/practices/:id edits it and re-derives the delivery statuses", async () => {
  const app = await startTestServer();
  try {
    const response = await putPractice(app, 1, { title: "Variables", dueDate: "2026-10-10" });
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/json/);

    const document = await response.json();
    assert.deepEqual(Object.keys(document).sort(), ["deliveries", "practices", "students"]);
    assert.equal(document.practices.length, 3);
    assert.deepEqual(
      document.practices.find((practice) => practice.id === 1),
      { id: 1, title: "Variables", dueDate: "2026-10-10" },
    );

    // The delivery of student 1 keeps its date but is late now…
    const delivery = document.deliveries.find(
      (item) => item.studentId === 1 && item.practiceId === 1,
    );
    assert.equal(delivery.date, "2026-10-14");
    assert.equal(statusFor(delivery, { dueDate: "2026-10-10" }), "late");

    // …and on time again when the due date moves after it.
    const again = await putPractice(app, 1, { title: "Variables", dueDate: "2026-10-18" });
    assert.equal(again.status, 200);
    const updated = await again.json();
    assert.equal(statusFor(delivery, updated.practices.find((p) => p.id === 1)), "on-time");

    const saved = JSON.parse(await readFile(app.dataFile, "utf8"));
    assert.equal(saved.practices.find((practice) => practice.id === 1).dueDate, "2026-10-18");
    // The delivery date is never rewritten by a practice edit.
    assert.equal(
      saved.deliveries.find((item) => item.studentId === 1 && item.practiceId === 1).date,
      "2026-10-14",
    );
  } finally {
    await app.close();
  }
});

test("PUT /api/practices/:id with an invalid body answers 400 and an unknown id 404, changing nothing", async () => {
  const app = await startTestServer();
  try {
    const before = await readFile(app.dataFile, "utf8");

    for (const body of [
      "{}",
      '{"dueDate": "2026-12-20"}',
      '{"title": "   ", "dueDate": "2026-12-20"}',
      '{"title": "Arrays", "dueDate": "2026-13-01"}',
      "no-es-json",
    ]) {
      const response = await putPractice(app, 1, body);
      assert.equal(response.status, 400, `body ${body} must answer 400`);
      assert.equal(typeof (await response.json()).error, "string");
    }

    const unknown = await putPractice(app, 99, { title: "Arrays", dueDate: "2026-12-20" });
    assert.equal(unknown.status, 404);
    assert.match(unknown.headers.get("content-type"), /application\/json/);
    assert.equal(typeof (await unknown.json()).error, "string");

    assert.equal(await readFile(app.dataFile, "utf8"), before);
  } finally {
    await app.close();
  }
});

test("DELETE /api/practices/:id removes the practice and every one of its deliveries", async () => {
  const app = await startTestServer();
  try {
    const response = await deletePractice(app, 1);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type"), /application\/json/);

    const document = await response.json();
    assert.deepEqual(Object.keys(document).sort(), ["deliveries", "practices", "students"]);
    assert.equal(document.practices.length, 2);
    assert.equal(document.practices.some((practice) => practice.id === 1), false);
    // Four fixture deliveries belong to practice 1: the 11-entry list drops to 7.
    assert.equal(document.deliveries.length, 7);
    assert.equal(document.deliveries.some((item) => item.practiceId === 1), false);

    // Neither the response nor the temporary file keeps a delivery of practice 1.
    const saved = JSON.parse(await readFile(app.dataFile, "utf8"));
    assert.equal(saved.practices.some((practice) => practice.id === 1), false);
    assert.equal(saved.deliveries.some((item) => item.practiceId === 1), false);
  } finally {
    await app.close();
  }
});

test("DELETE /api/practices/:id with an unknown id answers 404 and changes nothing", async () => {
  const app = await startTestServer();
  try {
    const before = await readFile(app.dataFile, "utf8");

    const response = await deletePractice(app, 99);
    assert.equal(response.status, 404);
    assert.match(response.headers.get("content-type"), /application\/json/);
    assert.equal(typeof (await response.json()).error, "string");

    assert.equal(await readFile(app.dataFile, "utf8"), before);
  } finally {
    await app.close();
  }
});

test("the practice routes never modify data/lliuraments.json", async () => {
  const app = await startTestServer();
  try {
    const original = await readFile(path.join(ROOT, "data", "lliuraments.json"), "utf8");

    await postPractice(app, { title: "Arrays", dueDate: "2026-12-20" });
    await putPractice(app, 2, { title: "Loops", dueDate: "2026-11-30" });
    await deletePractice(app, 1);

    // The temporary copy moved, the original file did not.
    assert.equal(await readFile(app.dataFile, "utf8") !== original, true);
    assert.equal(await readFile(path.join(ROOT, "data", "lliuraments.json"), "utf8"), original);
  } finally {
    await app.close();
  }
});
