// Pure date helpers. All dates are "YYYY-MM-DD" strings.
const DAY_MS = 86_400_000;

export function todayString(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function toUtc(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = toUtc(value);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

// Whole days from `from` to `to` (negative if `to` is earlier).
export function daysBetween(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

// Allows one day of slack so a device in a time zone ahead of the server is not rejected.
export function isFutureDate(value, today = todayString()) {
  return daysBetween(today, value) > 1;
}

// batch needs { arrivalDate, ageAtArrivalWeeks }.
export function currentAgeDays(batch, onDate = todayString()) {
  return batch.ageAtArrivalWeeks * 7 + Math.max(daysBetween(batch.arrivalDate, onDate), 0);
}

export function currentAgeWeeks(batch, onDate = todayString()) {
  return Math.floor(currentAgeDays(batch, onDate) / 7);
}
