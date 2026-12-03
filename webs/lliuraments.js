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
