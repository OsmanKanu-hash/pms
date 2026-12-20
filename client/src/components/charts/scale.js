// Shared helpers for the chart axes.

// A scale from zero to a round number above the largest value, with evenly
// spaced round ticks. Pass integer: true for counts (eggs, birds), so the
// ticks never fall between whole numbers.
export function niceScale(largest, { tickCount = 4, integer = false } = {}) {
  const max = Math.max(Number(largest) || 0, integer ? tickCount : 1);
  const raw = max / tickCount;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const scaled = raw / magnitude;
  let step = (scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10) * magnitude;
  if (integer) step = Math.max(1, Math.round(step));
  const top = Math.ceil(max / step) * step;
  return { top, ticks: Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step) };
}

const compact = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 });

// Axis numbers: in full below 10,000 (0 / 2,000 / 4,000), compact on an axis
// that reaches it (0 / 10K / 20K). One style for the whole axis.
export function axisNumber(value, top) {
  return top >= 10_000 ? compact.format(value) : Number(value).toLocaleString();
}

export function compactNumber(value) {
  return compact.format(Number(value) || 0);
}

// Indexes of the x-axis labels to show, so they never crowd: the first, the
// last, and evenly spaced ones between, at most `max` in all.
export function labelIndexes(count, max = 7) {
  if (count <= max) return new Set(Array.from({ length: count }, (_, index) => index));
  const step = Math.ceil((count - 1) / (max - 1));
  const picked = new Set([0, count - 1]);
  for (let index = step; index < count - step / 2; index += step) picked.add(index);
  return picked;
}
