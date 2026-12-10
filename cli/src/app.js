import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import {
  get_student_by_name,
  get_student_summary,
  get_pending_practices,
} from "./tools.js";

// Resolve the settings file relative to this module, not the current directory.
const settingsPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "settings.env"
);

/**
 * Reads cli/settings.env and stores each VARIABLE=value pair in process.env.
 * Empty lines and lines starting with # are ignored; surrounding quotes are
 * stripped from values.
 */
export function loadEnvSettings() {
  const content = readFileSync(settingsPath, "utf8");

  for (const line of content.split("\n")) {
    const trimmed = line.trim();

    if (trimmed === "" || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed
      .slice(separatorIndex + 1)
      .trim()
      .replace(/^"(.*)"$/, "$1")
      .replace(/^'(.*)'$/, "$1");

    process.env[key] = value;
  }
}

loadEnvSettings();

console.log("Lliuraments CLI");

// Read the data file (read-only) to pick the first student for the demo calls.
const dataPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "data",
  "lliuraments.json"
);
const data = JSON.parse(readFileSync(dataPath, "utf8"));
const firstStudent = data.students[0];
// The tool matches on first name only, so pass the first name.
const firstStudentName = firstStudent.name.trim().split(/\s+/)[0];

// Call the tools directly, without any model, and show each result.
console.log(
  "get_student_by_name:",
  JSON.stringify(get_student_by_name({ name: firstStudentName }))
);
console.log(
  "get_student_summary:",
  JSON.stringify(get_student_summary({ studentId: firstStudent.id }))
);
console.log(
  "get_pending_practices:",
  JSON.stringify(get_pending_practices({ studentId: firstStudent.id }))
);
console.log(
  "get_student_summary (invalid id):",
  JSON.stringify(get_student_summary({ studentId: 999 }))
);

// System message that frames the assistant's role and constraints.
const SYSTEM_MESSAGE = {
  role: "system",
  content:
    "You are an assistant for a teacher using a command-line tool about assignment deliveries. The user may write in Catalan, Spanish, or English. Always answer in the same language as the user. You cannot access the data directly. You can only request the available functions. Use function calling when you need information about students, their deliveries or their pending assignments. Never invent data.",
};

// Conversation to send to the model. The first student's first name is written
// directly into the user message.
const messages = [
  SYSTEM_MESSAGE,
  { role: "user", content: "Quantes pràctiques té pendents Anna?" },
];

// Show the messages. Do not call any model yet.
console.log(JSON.stringify(messages, null, 2));
