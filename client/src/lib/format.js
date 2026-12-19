// Pure display helpers. No React, no data fetching.

// Today's date as "YYYY-MM-DD" in the device's own time zone.
export function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function formatNumber(value) {
  return (Number(value) || 0).toLocaleString();
}

export function formatKg(value) {
  return `${(Number(value) || 0).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} kg`;
}

export function formatLeones(value) {
  return `Le ${formatAmount(value)}`;
}

// An amount of money without the currency, e.g. "16,020,000" or "1,250.5".
export function formatAmount(value) {
  return (Number(value) || 0).toLocaleString(undefined, { maximumFractionDigits: 2 });
}

// "2026-05-16" -> "May 16". Built from the parts so the time zone cannot shift the day.
export function shortDate(value) {
  if (!value) return "No date";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function ordinal(value) {
  const lastTwoDigits = value % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 13) return `${value}th`;
  const lastDigit = value % 10;
  if (lastDigit === 1) return `${value}st`;
  if (lastDigit === 2) return `${value}nd`;
  if (lastDigit === 3) return `${value}rd`;
  return `${value}th`;
}

// How a batch is named in dropdowns and tables. Works for a batch object and
// for records that carry { birdType, batchArrivalDate }.
export function batchLabel(batch) {
  if (!batch) return "Unknown batch";
  const arrived = batch.arrivalDate ?? batch.batchArrivalDate;
  return `${batch.birdType ?? "Layers"} · arrived ${shortDate(arrived)}`;
}

// "Amina Kamara" -> "AK", for avatars.
export function initials(name) {
  const letters = (name ?? "").split(/\s+/).filter(Boolean).map((part) => part[0]).slice(0, 2).join("");
  return letters.toUpperCase() || "?";
}

// "2026-12-19" moved by a number of days (negative for earlier), in local time.
export function shiftDate(dateKey, days) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(year, month - 1, day + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// part as a percentage of whole, to one decimal place; 0 when whole is 0.
// Whole days from one "YYYY-MM-DD" date to another; negative if `to` is earlier.
export function daysBetween(from, to) {
  const utc = (key) => { const [year, month, day] = key.split("-").map(Number); return Date.UTC(year, month - 1, day); };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

export function percentOf(part, whole) {
  return whole ? Math.round((part / whole) * 1000) / 10 : 0;
}

// "2026-12-19" -> "Dec 19, 2026", for tables that span more than one year.
export function longDate(value) {
  if (!value) return "No date";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
