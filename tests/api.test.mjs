// API tests: the server runs on port 0 against a temporary copy of the
// data, so no test ever touches data/lliuraments.json.

import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { createServer } from "../server.js";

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
