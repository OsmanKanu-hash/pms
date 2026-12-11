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
  return `${(Number(value) || 0).toFixed(1)} kg`;
}

export function formatLeones(value) {
  const amount = Number(value) || 0;
  return `Le ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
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
