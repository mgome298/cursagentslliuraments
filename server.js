// Thin HTTP server: static files from webs/ + the /api JSON routes.
// Node built-ins only. The data file is read from disk on every request and
// rewritten (temp file + rename) on every successful write.

import { createServer as createHttpServer } from "node:http";
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

import {
  addPractice,
  addStudent,
  deletePractice,
  deleteStudent,
  editPractice,
  markDelivery,
  renameStudent,
  undoDelivery,
} from "./webs/lliuraments.js";

const WEB_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "webs");

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

// The delivery routes ("/api/deliveries/<studentId>/<practiceId>") have numeric ids.
const DELIVERY_ROUTE = /^\/api\/deliveries\/(\d+)\/(\d+)$/;

// The student routes ("/api/students/<id>") have a numeric id too.
const STUDENT_ROUTE = /^\/api\/students\/(\d+)$/;

// The practice routes ("/api/practices/<id>") use a numeric id as well.
const PRACTICE_ROUTE = /^\/api\/practices\/(\d+)$/;

const MAX_BODY_BYTES = 100 * 1024;

function sendJson(res, statusCode, body) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

/**
 * Collect the request body (capped at MAX_BODY_BYTES) into a string.
 * Resolves with null when the body exceeds the limit.
 */
function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    let aborted = false;
    req.on("data", (chunk) => {
      if (aborted) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        aborted = true;
        resolve(null);
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!aborted) resolve(Buffer.concat(chunks).toString("utf8"));
    });
  });
}

/**
 * Atomic save: write a temp file next to the data, then rename it.
 */
async function saveDocument(dataFile, data) {
  const tempFile = `${dataFile}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(tempFile, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  await rename(tempFile, dataFile);
}

/**
 * Read and parse a JSON request body. Answers 400 itself and returns
 * { ok: false } when the body is too large or is not valid JSON.
 */
async function readJsonBody(req, res) {
  const body = await readBody(req);
  if (body === null) {
    sendJson(res, 400, { error: "Request body too large" });
    return { ok: false };
  }
  try {
    return { ok: true, payload: JSON.parse(body) };
  } catch {
    sendJson(res, 400, { error: "Invalid JSON body" });
    return { ok: false };
  }
}

/**
 * Read the document from disk, apply `mutate` and, when it succeeds, save the
 * new document and answer 200 with it. A failed mutation answers its status
 * and error, and nothing is written to disk.
 */
async function updateDocument(res, dataFile, mutate) {
  let result;
  try {
    // Read from disk on every request: no in-memory copy of the data.
    const raw = await readFile(dataFile, "utf8");
    result = mutate(JSON.parse(raw));
  } catch {
    sendJson(res, 404, { error: "Data file not found" });
    return;
  }

  if (!result.ok) {
    sendJson(res, result.status, { error: result.error });
    return;
  }

  try {
    await saveDocument(dataFile, result.data);
    sendJson(res, 200, result.data);
  } catch {
    sendJson(res, 500, { error: "Could not save the data file" });
  }
}

/**
 * True when a relative path would escape the webs/ directory.
 */
function escapesWebs(relative) {
  const normalized = path.normalize(relative);
  return (
    normalized === ".." ||
    normalized.startsWith(`..${path.sep}`) ||
    path.isAbsolute(normalized)
  );
}

/**
 * Map a URL path to a file directly inside webs/, or null when the path
 * escapes that directory (path traversal) or is not a served file.
 */
function resolveStaticFile(pathname, rawTarget) {
  const toRelative = (p) => (p === "/" ? "index.html" : p.replace(/^\/+/, ""));
  const decoded = toRelative(pathname);
  const raw = toRelative(rawTarget.split("?")[0]);
  if (escapesWebs(decoded) || escapesWebs(raw)) {
    return null;
  }
  return path.join(WEB_DIR, decoded);
}

export function createServer(dataFile) {
  return createHttpServer(async (req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    if (req.method === "GET" && pathname === "/api/data") {
      try {
        // Read from disk on every request: no in-memory copy of the data.
        const raw = await readFile(dataFile, "utf8");
        sendJson(res, 200, JSON.parse(raw));
      } catch {
        sendJson(res, 404, { error: "Data file not found" });
      }
      return;
    }

    const deliveryMatch = DELIVERY_ROUTE.exec(pathname);
    if (req.method === "PUT" && deliveryMatch) {
      const studentId = Number(deliveryMatch[1]);
      const practiceId = Number(deliveryMatch[2]);

      const body = await readBody(req);
      if (body === null) {
        sendJson(res, 400, { error: "Request body too large" });
        return;
      }

      let payload;
      try {
        payload = JSON.parse(body);
      } catch {
        sendJson(res, 400, { error: "Invalid JSON body" });
        return;
      }

      let result;
      try {
        // Read from disk on every request: no in-memory copy of the data.
        const raw = await readFile(dataFile, "utf8");
        result = markDelivery(JSON.parse(raw), studentId, practiceId, payload?.date);
      } catch {
        sendJson(res, 404, { error: "Data file not found" });
        return;
      }

      if (!result.ok) {
        sendJson(res, result.status, { error: result.error });
        return;
      }

      try {
        await saveDocument(dataFile, result.data);
        sendJson(res, 200, result.data);
      } catch {
        sendJson(res, 500, { error: "Could not save the data file" });
      }
      return;
    }

    if (req.method === "DELETE" && deliveryMatch) {
      const studentId = Number(deliveryMatch[1]);
      const practiceId = Number(deliveryMatch[2]);

      let result;
      try {
        // Read from disk on every request: no in-memory copy of the data.
        const raw = await readFile(dataFile, "utf8");
        result = undoDelivery(JSON.parse(raw), studentId, practiceId);
      } catch {
        sendJson(res, 404, { error: "Data file not found" });
        return;
      }

      if (!result.ok) {
        sendJson(res, result.status, { error: result.error });
        return;
      }

      try {
        await saveDocument(dataFile, result.data);
        sendJson(res, 200, result.data);
      } catch {
        sendJson(res, 500, { error: "Could not save the data file" });
      }
      return;
    }

    if (deliveryMatch) {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    if (req.method === "POST" && pathname === "/api/students") {
      const body = await readJsonBody(req, res);
      if (!body.ok) return;
      await updateDocument(res, dataFile, (data) =>
        addStudent(data, body.payload?.name, body.payload?.group),
      );
      return;
    }

    const studentMatch = STUDENT_ROUTE.exec(pathname);
    if (req.method === "PUT" && studentMatch) {
      const studentId = Number(studentMatch[1]);
      const body = await readJsonBody(req, res);
      if (!body.ok) return;
      await updateDocument(res, dataFile, (data) =>
        renameStudent(data, studentId, body.payload?.name, body.payload?.group),
      );
      return;
    }

    if (req.method === "DELETE" && studentMatch) {
      const studentId = Number(studentMatch[1]);
      await updateDocument(res, dataFile, (data) => deleteStudent(data, studentId));
      return;
    }

    if (studentMatch || pathname === "/api/students") {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    if (req.method === "POST" && pathname === "/api/practices") {
      const body = await readJsonBody(req, res);
      if (!body.ok) return;
      await updateDocument(res, dataFile, (data) =>
        addPractice(data, body.payload?.title, body.payload?.dueDate),
      );
      return;
    }

    const practiceMatch = PRACTICE_ROUTE.exec(pathname);
    if (req.method === "PUT" && practiceMatch) {
      const practiceId = Number(practiceMatch[1]);
      const body = await readJsonBody(req, res);
      if (!body.ok) return;
      await updateDocument(res, dataFile, (data) =>
        editPractice(data, practiceId, body.payload?.title, body.payload?.dueDate),
      );
      return;
    }

    if (req.method === "DELETE" && practiceMatch) {
      const practiceId = Number(practiceMatch[1]);
      await updateDocument(res, dataFile, (data) => deletePractice(data, practiceId));
      return;
    }

    if (practiceMatch || pathname === "/api/practices") {
      sendJson(res, 404, { error: "Not found" });
      return;
    }

    const filePath = req.method === "GET" ? resolveStaticFile(pathname, req.url) : null;
    if (filePath) {
      const extension = path.extname(filePath);
      try {
        const content = await readFile(filePath);
        res.writeHead(200, { "Content-Type": CONTENT_TYPES[extension] ?? "text/plain; charset=utf-8" });
        res.end(content);
      } catch {
        sendJson(res, 404, { error: "Not found" });
      }
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  });
}

// Only listen when run directly, so tests can start the server on port 0.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dataFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "lliuraments.json");
  createServer(dataFile).listen(process.env.PORT || 3000, () => {
    console.log(`Server listening on http://localhost:${process.env.PORT || 3000}`);
  });
}
