// Pure logic shared by the browser page (main.js) and server.js.
// No DOM and no fetch code in this file.

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Parse a "YYYY-MM-DD" string into a UTC Date, so comparisons are not
 * affected by the machine's local time zone.
 */
function parseIsoDate(isoDate) {
  return new Date(`${isoDate}T00:00:00Z`);
}

/**
 * Status of one delivery against its practice.
 * - no delivery -> "pending"
 * - date <= dueDate (due date included) -> "on-time"
 * - date > dueDate -> "late"
 */
export function statusFor(delivery, practice) {
  if (!delivery || !delivery.date) return "pending";
  return delivery.date <= practice.dueDate ? "on-time" : "late";
}

/**
 * Counters for one student's deliveries, over the list of practices.
 * `deliveries` are the deliveries of that student only.
 * submitted = on-time + late, pending = practices without a delivery.
 */
export function studentSummary(deliveries, practices) {
  let submitted = 0;
  let late = 0;
  for (const practice of practices) {
    const delivery = deliveries.find((item) => item.practiceId === practice.id);
    const status = statusFor(delivery, practice);
    if (status === "pending") continue;
    submitted += 1;
    if (status === "late") late += 1;
  }
  return { submitted, late, pending: practices.length - submitted };
}

/**
 * Progress of one practice at a given date.
 * `deliveries` is the full deliveries array; it is filtered by practiceId.
 * percent = delivered / totalStudents * 100, rounded to one decimal.
 * daysRemaining = dueDate - today in days (negative = overdue, 0 = today).
 */
export function practiceSummary(deliveries, practice, today, totalStudents = 0) {
  const delivered = deliveries.filter((item) => item.practiceId === practice.id).length;
  const percent = totalStudents > 0
    ? Math.round((delivered / totalStudents) * 1000) / 10
    : 0;
  const daysRemaining = Math.round(
    (parseIsoDate(practice.dueDate).getTime() - parseIsoDate(today).getTime()) / DAY_MS,
  );
  return { percent, daysRemaining };
}

/**
 * "2026-02-20" -> "20/02/2026"
 */
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

/**
 * True for a real calendar date written as "YYYY-MM-DD" (UTC), so a
 * round-trip through Date rejects impossible days like "2026-02-30".
 */
export function isValidDate(isoDate) {
  if (typeof isoDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return false;
  }
  const parsed = parseIsoDate(isoDate);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.toISOString().slice(0, 10) === isoDate;
}

/**
 * Mark one delivery on a copy of the document (the input is never mutated).
 * - unknown student or practice -> { ok: false, status: 404, error }
 * - the pair already has a delivery -> { ok: false, status: 409, error }
 * - otherwise -> { ok: true, data } with the new document
 */
export function markDelivery(data, studentId, practiceId, date) {
  if (!isValidDate(date)) {
    return { ok: false, status: 400, error: "Invalid delivery date" };
  }
  const student = data.students.find((item) => item.id === studentId);
  const practice = data.practices.find((item) => item.id === practiceId);
  if (!student || !practice) {
    return { ok: false, status: 404, error: "Unknown student or practice" };
  }
  const exists = data.deliveries.some(
    (item) => item.studentId === studentId && item.practiceId === practiceId,
  );
  if (exists) {
    return { ok: false, status: 409, error: "This delivery is already marked" };
  }
  return {
    ok: true,
    data: {
      ...data,
      deliveries: [...data.deliveries, { studentId, practiceId, date }],
    },
  };
}

/**
 * Add a student on a copy of the document (the input is never mutated).
 * The new id is the max existing id + 1.
 * - missing or blank name -> { ok: false, status: 400, error }
 * - otherwise -> { ok: true, data } with the new document
 */
export function addStudent(data, name, group) {
  const cleanName = typeof name === "string" ? name.trim() : "";
  if (!cleanName) {
    return { ok: false, status: 400, error: "The student name is required" };
  }
  const cleanGroup = typeof group === "string" ? group.trim() : "";
  const nextId = data.students.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  return {
    ok: true,
    data: {
      ...data,
      students: [...data.students, { id: nextId, name: cleanName, group: cleanGroup }],
    },
  };
}

/**
 * Replace one student's name and group on a copy of the document (the input is
 * never mutated).
 * - missing or blank name -> { ok: false, status: 400, error }
 * - unknown student -> { ok: false, status: 404, error }
 * - otherwise -> { ok: true, data } with the new document
 */
export function renameStudent(data, studentId, name, group) {
  const cleanName = typeof name === "string" ? name.trim() : "";
  if (!cleanName) {
    return { ok: false, status: 400, error: "The student name is required" };
  }
  if (!data.students.some((item) => item.id === studentId)) {
    return { ok: false, status: 404, error: "Unknown student" };
  }
  const cleanGroup = typeof group === "string" ? group.trim() : "";
  return {
    ok: true,
    data: {
      ...data,
      students: data.students.map((item) =>
        item.id === studentId ? { ...item, name: cleanName, group: cleanGroup } : item,
      ),
    },
  };
}

/**
 * Remove one student and all of their deliveries on a copy of the document
 * (the input is never mutated).
 * - unknown student -> { ok: false, status: 404, error }
 * - otherwise -> { ok: true, data } with the new document
 */
export function deleteStudent(data, studentId) {
  if (!data.students.some((item) => item.id === studentId)) {
    return { ok: false, status: 404, error: "Unknown student" };
  }
  return {
    ok: true,
    data: {
      ...data,
      students: data.students.filter((item) => item.id !== studentId),
      deliveries: data.deliveries.filter((item) => item.studentId !== studentId),
    },
  };
}

/**
 * Add a practice on a copy of the document (the input is never mutated).
 * The new id is the max existing id + 1.
 * - missing or blank title, or an invalid dueDate -> { ok: false, status: 400, error }
 * - otherwise -> { ok: true, data } with the new document
 */
export function addPractice(data, title, dueDate) {
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  if (!cleanTitle) {
    return { ok: false, status: 400, error: "The practice title is required" };
  }
  if (!isValidDate(dueDate)) {
    return { ok: false, status: 400, error: "Invalid due date" };
  }
  const nextId = data.practices.reduce((max, item) => Math.max(max, item.id), 0) + 1;
  return {
    ok: true,
    data: {
      ...data,
      practices: [...data.practices, { id: nextId, title: cleanTitle, dueDate }],
    },
  };
}

/**
 * Replace one practice's title and due date on a copy of the document (the
 * input is never mutated). Status is never stored, so every delivery of that
 * practice re-derives against the new dueDate.
 * - missing or blank title, or an invalid dueDate -> { ok: false, status: 400, error }
 * - unknown practice -> { ok: false, status: 404, error }
 * - otherwise -> { ok: true, data } with the new document
 */
export function editPractice(data, practiceId, title, dueDate) {
  const cleanTitle = typeof title === "string" ? title.trim() : "";
  if (!cleanTitle) {
    return { ok: false, status: 400, error: "The practice title is required" };
  }
  if (!isValidDate(dueDate)) {
    return { ok: false, status: 400, error: "Invalid due date" };
  }
  if (!data.practices.some((item) => item.id === practiceId)) {
    return { ok: false, status: 404, error: "Unknown practice" };
  }
  return {
    ok: true,
    data: {
      ...data,
      practices: data.practices.map((item) =>
        item.id === practiceId ? { ...item, title: cleanTitle, dueDate } : item,
      ),
    },
  };
}

/**
 * Remove one practice and all of its deliveries on a copy of the document
 * (the input is never mutated).
 * - unknown practice -> { ok: false, status: 404, error }
 * - otherwise -> { ok: true, data } with the new document
 */
export function deletePractice(data, practiceId) {
  if (!data.practices.some((item) => item.id === practiceId)) {
    return { ok: false, status: 404, error: "Unknown practice" };
  }
  return {
    ok: true,
    data: {
      ...data,
      practices: data.practices.filter((item) => item.id !== practiceId),
      deliveries: data.deliveries.filter((item) => item.practiceId !== practiceId),
    },
  };
}

/**
 * Remove one delivery on a copy of the document (the input is never mutated),
 * which returns that pair to "pending".
 * - unknown student or practice -> { ok: false, status: 404, error }
 * - the pair has no delivery -> { ok: false, status: 404, error }
 * - otherwise -> { ok: true, data } with the new document
 */
export function undoDelivery(data, studentId, practiceId) {
  const student = data.students.find((item) => item.id === studentId);
  const practice = data.practices.find((item) => item.id === practiceId);
  if (!student || !practice) {
    return { ok: false, status: 404, error: "Unknown student or practice" };
  }
  const exists = data.deliveries.some(
    (item) => item.studentId === studentId && item.practiceId === practiceId,
  );
  if (!exists) {
    return { ok: false, status: 404, error: "This delivery is not marked" };
  }
  return {
    ok: true,
    data: {
      ...data,
      deliveries: data.deliveries.filter(
        (item) => !(item.studentId === studentId && item.practiceId === practiceId),
      ),
    },
  };
}

/**
 * Filter a list of students by name (case-insensitive substring match).
 * Returns a new array with the students whose name contains the query.
 * The input array is never mutated.
 * A missing, non-string, blank or whitespace-only query returns a copy of
 * every student.
 */
export function filterStudentsByName(students, query) {
  const cleanQuery = typeof query === "string" ? query.trim().toLowerCase() : "";
  if (!cleanQuery) return [...students];
  return students.filter((student) =>
    student.name.toLowerCase().includes(cleanQuery),
  );
}
