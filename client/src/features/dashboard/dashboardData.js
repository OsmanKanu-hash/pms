// Calculations behind the dashboard: periods, the monthly series for the
// charts and laying rates. Plain functions over the records the page already has; no React, no requests. Dates are "YYYY-MM-DD" strings.
import { shiftDate } from "../../lib/format.js";

// The periods the trend charts can cover. One choice applies to every trend
// chart, so their figures always describe the same days.
export const TREND_PERIODS = {
  "7d": { label: "7 days", phrase: "the last 7 days", days: 7 },
  "30d": { label: "30 days", phrase: "the last 30 days", days: 30 },
  "90d": { label: "90 days", phrase: "the last 90 days", days: 90 },
  year: { label: "This year", phrase: "this year" },
};

export function periodRange(period, today) {
  if (period === "year") return { from: `${today.slice(0, 4)}-01-01`, to: today };
  return { from: shiftDate(today, -(TREND_PERIODS[period].days - 1)), to: today };
}

export const inRange = (record, { from, to }) => record.recordedOn >= from && record.recordedOn <= to;

const monthName = (year, monthIndex, style) =>
  new Date(year, monthIndex, 1).toLocaleDateString(undefined, style === "long" ? { month: "long", year: "numeric" } : { month: "short" });

const sum = (items, valueOf) => items.reduce((total, item) => total + (Number(valueOf(item)) || 0), 0);
const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : null);

// Eggs for each of the last `count` months, ending with the current month
// (which is only "so far"). A month with no records is null, so the line
// breaks there rather than claiming nothing was laid.
export function monthlyEggSeries(today, records, count = 12) {
  const byMonth = new Map();
  for (const record of records) {
    const key = record.recordedOn.slice(0, 7);
    const month = byMonth.get(key) ?? { eggs: 0, layers: 0 };
    month.eggs += Number(record.eggs) || 0;
    month.layers += Number(record.layersAliveOnDate) || 0;
    byMonth.set(key, month);
  }
  const year = Number(today.slice(0, 4));
  const monthIndex = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: count }, (_, offset) => {
    const date = new Date(year, monthIndex - (count - 1 - offset), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const month = byMonth.get(key);
    const isCurrent = offset === count - 1;
    return {
      label: `${monthName(date.getFullYear(), date.getMonth(), "long")}${isCurrent ? " (so far)" : ""}`,
      axisLabel: monthName(date.getFullYear(), date.getMonth(), "short"),
      value: month ? month.eggs : null,
      note: month ? `${percent(month.eggs, month.layers)}% average laying rate` : undefined,
      partial: isCurrent,
    };
  });
}

// The first day of the month `count - 1` months before today's month, so the
// range covers the same months as monthlyEggSeries.
export function monthsBackStart(today, count = 12) {
  const date = new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 - (count - 1), 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-01`;
}

// Total eggs and the laying rate over a range: { eggs, layers, rate, days }.
export function eggTotals(records, range) {
  const inside = records.filter((record) => inRange(record, range));
  const eggs = sum(inside, (record) => record.eggs);
  const layers = sum(inside, (record) => record.layersAliveOnDate);
  return { eggs, layers, rate: percent(eggs, layers), days: new Set(inside.map((record) => record.recordedOn)).size };
}

// Income and spending for each of the last `count` months, ending with the
// current month (marked partial: it is only "so far").
export function monthlyMoneySeries(today, income, spending, count = 12) {
  const totals = new Map();
  const add = (records, key) => {
    for (const record of records) {
      const month = record.recordedOn.slice(0, 7);
      const entry = totals.get(month) ?? { income: 0, spending: 0 };
      entry[key] += Number(record.amount) || 0;
      totals.set(month, entry);
    }
  };
  add(income, "income");
  add(spending, "spending");
  const year = Number(today.slice(0, 4));
  const monthIndex = Number(today.slice(5, 7)) - 1;
  return Array.from({ length: count }, (_, offset) => {
    const date = new Date(year, monthIndex - (count - 1 - offset), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const isCurrent = offset === count - 1;
    const short = monthName(date.getFullYear(), date.getMonth(), "short");
    return {
      label: `${monthName(date.getFullYear(), date.getMonth(), "long")}${isCurrent ? " (so far)" : ""}`,
      axisLabel: short,
      shortLabel: short[0],
      values: totals.get(key) ?? { income: 0, spending: 0 },
      partial: isCurrent,
    };
  });
}
