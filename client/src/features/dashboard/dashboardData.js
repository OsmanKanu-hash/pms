// Calculations behind the dashboard: periods, the series for the charts and
// laying rates. Plain functions over the records the
// page already has; no React, no requests. Dates are "YYYY-MM-DD" strings.
import { longDate, shiftDate, shortDate } from "../../lib/format.js";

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

export function daysFrom(from, to) {
  const days = [];
  for (let day = from; day <= to; day = shiftDate(day, 1)) days.push(day);
  return days;
}

const monthName = (year, monthIndex, style) =>
  new Date(year, monthIndex, 1).toLocaleDateString(undefined, style === "long" ? { month: "long", year: "numeric" } : { month: "short" });

const sum = (items, valueOf) => items.reduce((total, item) => total + (Number(valueOf(item)) || 0), 0);
const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : null);

// Eggs and layers counted on each recorded day: Map(date -> { eggs, layers }).
function eggsByDay(records) {
  const days = new Map();
  for (const record of records) {
    const day = days.get(record.recordedOn) ?? { eggs: 0, layers: 0 };
    day.eggs += Number(record.eggs) || 0;
    day.layers += Number(record.layersAliveOnDate) || 0;
    days.set(record.recordedOn, day);
  }
  return days;
}

// Eggs for the egg production chart: one point per day, or per month for
// "This year". A day or month with no records is null, so the line breaks
// rather than claiming nothing was laid.
export function eggSeries(period, today, records) {
  const range = periodRange(period, today);
  const byDay = eggsByDay(records.filter((record) => inRange(record, range)));

  if (period === "year") {
    const year = Number(today.slice(0, 4));
    return Array.from({ length: 12 }, (_, monthIndex) => {
      const days = [...byDay.entries()].filter(([day]) => Number(day.slice(5, 7)) === monthIndex + 1).map(([, day]) => day);
      const eggs = sum(days, (day) => day.eggs);
      const layers = sum(days, (day) => day.layers);
      return {
        label: monthName(year, monthIndex, "long"),
        axisLabel: monthName(year, monthIndex, "short"),
        value: days.length ? eggs : null,
        note: days.length ? `${percent(eggs, layers)}% average laying rate` : undefined,
      };
    });
  }

  return daysFrom(range.from, today).map((day) => {
    const entry = byDay.get(day);
    return {
      label: longDate(day),
      axisLabel: shortDate(day),
      value: entry ? entry.eggs : null,
      note: entry ? `${percent(entry.eggs, entry.layers)}% laying rate` : undefined,
    };
  });
}

// Total eggs and the laying rate over a range: { eggs, layers, rate, days }.
export function eggTotals(records, range) {
  const inside = records.filter((record) => inRange(record, range));
  const eggs = sum(inside, (record) => record.eggs);
  const layers = sum(inside, (record) => record.layersAliveOnDate);
  return { eggs, layers, rate: percent(eggs, layers), days: new Set(inside.map((record) => record.recordedOn)).size };
}

// Income and spending for the money chart: per day for 7 days, per week for
// 30 or 90 days, per month for the year. Months still to come are null.
export function moneySeries(period, today, income, spending) {
  const range = periodRange(period, today);
  const totalsFor = (from, to) => {
    const inside = (record) => record.recordedOn >= from && record.recordedOn <= to;
    return { income: sum(income.filter(inside), (record) => record.amount), spending: sum(spending.filter(inside), (record) => record.amount) };
  };

  if (period === "year") {
    const year = Number(today.slice(0, 4));
    const currentMonth = Number(today.slice(5, 7));
    return Array.from({ length: 12 }, (_, monthIndex) => {
      const month = String(monthIndex + 1).padStart(2, "0");
      const values = monthIndex + 1 > currentMonth ? { income: null, spending: null } : totalsFor(`${year}-${month}-01`, `${year}-${month}-31`);
      return { label: monthName(year, monthIndex, "long"), axisLabel: monthName(year, monthIndex, "short"), shortLabel: monthName(year, monthIndex, "short")[0], values };
    });
  }

  if (period === "7d") {
    return daysFrom(range.from, today).map((day) => ({ label: longDate(day), axisLabel: shortDate(day), values: totalsFor(day, day) }));
  }

  // Weeks counted back from today, so the latest bar is always a full 7 days.
  const weeks = [];
  for (let end = today; end >= range.from; end = shiftDate(end, -7)) {
    const start = shiftDate(end, -6) < range.from ? range.from : shiftDate(end, -6);
    weeks.unshift({ label: `${shortDate(start)} to ${shortDate(end)}`, axisLabel: shortDate(start), values: totalsFor(start, end) });
  }
  return weeks;
}
