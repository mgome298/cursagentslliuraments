import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Resolve the data file relative to this module, not the current directory.
// From cli/src/ go up two levels to the repository root, then into data/.
const dataPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "data",
  "lliuraments.json"
);

/**
 * Reads data/lliuraments.json fresh on every call. Never writes to it.
 */
function readData() {
  return JSON.parse(readFileSync(dataPath, "utf8"));
}

/**
 * Lowercases a string and removes diacritics so that "Júlia" and "julia"
 * compare equal.
 */
function normalizeName(value) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Returns the first name of a full name, normalized for comparison.
 */
function firstName(student) {
  return normalizeName(student.name.trim().split(/\s+/)[0]);
}

/**
 * Validates studentId: it must be an integer matching an existing student.
 * Returns the student or an error object.
 */
function findStudent(students, studentId) {
  if (!Number.isInteger(studentId)) {
    return { error: "studentId must be an integer" };
  }

  const student = students.find((candidate) => candidate.id === studentId);
  if (!student) {
    return { error: "student not found" };
  }

  return { student };
}

/**
 * Finds a student by first name, ignoring case and accents.
 * Returns the student or { error: "student not found" }.
 */
export function get_student_by_name({ name } = {}) {
  try {
    if (typeof name !== "string" || name.trim() === "") {
      return { error: "name must be a non-empty string" };
    }

    const { students } = readData();
    const target = normalizeName(name.trim());

    const student = students.find(
      (candidate) => firstName(candidate) === target
    );

    if (!student) {
      return { error: "student not found" };
    }

    return { ...student };
  } catch (error) {
    return { error: error.message };
  }
}

/**
 * Counts how many practices a student delivered on time, late and pending.
 * Returns { studentId, delivered, late, pending } or an error object.
 */
export function get_student_summary({ studentId } = {}) {
  try {
    const { practices, students, deliveries } = readData();

    const found = findStudent(students, studentId);
    if (found.error) {
      return found;
    }

    const studentDeliveries = deliveries.filter(
      (delivery) => delivery.studentId === studentId
    );

    let delivered = 0;
    let late = 0;

    for (const practice of practices) {
      const delivery = studentDeliveries.find(
        (candidate) => candidate.practiceId === practice.id
      );

      if (!delivery) {
        continue;
      }

      // ISO dates compare correctly as strings.
      if (delivery.date > practice.dueDate) {
        late += 1;
      } else {
        delivered += 1;
      }
    }

    const pending = practices.length - delivered - late;

    return { studentId, delivered, late, pending };
  } catch (error) {
    return { error: error.message };
  }
}

/**
 * Lists the practices a student has not delivered yet.
 * Returns { studentId, practices } or an error object.
 */
export function get_pending_practices({ studentId } = {}) {
  try {
    const { practices, students, deliveries } = readData();

    const found = findStudent(students, studentId);
    if (found.error) {
      return found;
    }

    const deliveredPracticeIds = new Set(
      deliveries
        .filter((delivery) => delivery.studentId === studentId)
        .map((delivery) => delivery.practiceId)
    );

    const pending = practices
      .filter((practice) => !deliveredPracticeIds.has(practice.id))
      .map(({ id, title, dueDate }) => ({ id, title, dueDate }));

    return { studentId, practices: pending };
  } catch (error) {
    return { error: error.message };
  }
}

/**
 * Maps each tool name to its function, ready to be used as a function-calling
 * tool registry.
 */
export const TOOLS = {
  get_student_by_name,
  get_student_summary,
  get_pending_practices,
};

/**
 * Function-calling tool definitions, one entry per tool, in the format
 * expected by the chat completions API.
 */
export const TOOL_DEFINITIONS = [
  {
    type: "function",
    function: {
      name: "get_student_by_name",
      description:
        "Finds a student by their first name, ignoring case and accents. " +
        "Use this first to resolve a student's id before calling " +
        "get_student_summary or get_pending_practices.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: {
            type: "string",
            description: "The student's first name.",
          },
        },
        required: ["name"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_student_summary",
      description:
        "Counts how many practices a student delivered on time, late, and " +
        "pending. Requires the student id obtained from get_student_by_name.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          studentId: {
            type: "integer",
            description: "The id of an existing student.",
          },
        },
        required: ["studentId"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_pending_practices",
      description:
        "Lists the practices a student has not delivered yet. Requires the " +
        "student id obtained from get_student_by_name.",
      parameters: {
        type: "object",
        additionalProperties: false,
        properties: {
          studentId: {
            type: "integer",
            description: "The id of an existing student.",
          },
        },
        required: ["studentId"],
      },
    },
  },
];
