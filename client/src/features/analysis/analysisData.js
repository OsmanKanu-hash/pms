// Calculations behind the Analysis page. Plain functions over the records the
// server sends for a date range (GET /api/analysis/records): no React, no
// requests. Dates are "YYYY-MM-DD" strings.
//
// The page asks for the chosen period and the one just before it in a single
// request; these functions split them, apply the bird type / batch filter and
// the search words, and work out the figures for each card.
import { batchLabel, daysBetween, shiftDate, shortDate } from "../../lib/format.js";

// ----- Periods -----

export const PERIODS = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "month", label: "This month" },
  { id: "lastMonth", label: "Last month" },
  { id: "year", label: "This year" },
  { id: "custom", label: "Custom range" },
];

const monthEnd = (key) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
};

// { from, to } for a period. custom: { from, to } typed by the person.
export function periodRange(id, today, custom = {}) {
  switch (id) {
    case "today": return { from: today, to: today };
    case "7d": return { from: shiftDate(today, -6), to: today };
    case "month": return { from: `${today.slice(0, 8)}01`, to: today };
    case "lastMonth": {
      const first = shiftDate(`${today.slice(0, 8)}01`, -1).slice(0, 8) + "01";
      return { from: first, to: monthEnd(first) };
    }
    case "year": return { from: `${today.slice(0, 4)}-01-01`, to: today };
    case "custom": {
      const from = custom.from || shiftDate(today, -29);
      const to = custom.to || today;
      return from <= to ? { from, to } : { from: to, to: from };
    }
    default: return { from: shiftDate(today, -29), to: today };
  }
}

export const rangeDays = ({ from, to }) => daysBetween(from, to) + 1;

// The same number of days just before the range, for "vs previous period".
export function previousRange(range) {
  const days = rangeDays(range);
  return { from: shiftDate(range.from, -days), to: shiftDate(range.from, -1) };
}

export function describeRange({ from, to }) {
  if (from === to) return shortDate(from);
  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  const start = new Date(`${from}T00:00:00`).toLocaleDateString(undefined, sameYear ? { month: "short", day: "numeric" } : { month: "short", day: "numeric", year: "numeric" });
  const end = new Date(`${to}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  return `${start} – ${end}`;
}

// ----- Filters -----

const inRange = (row, { from, to }) => row.date >= from && row.date <= to;
const sum = (rows, key) => rows.reduce((total, row) => total + (Number(row[key]) || 0), 0);

// The batches the bird type / batch filter keeps.
export function scopeBatches(batches, { birdType = "all", batchId = "all" }) {
  return batches.filter((batch) => (birdType === "all" || batch.birdType === birdType) && (batchId === "all" || batch.id === batchId));
}

// Records split into the chosen period and the one before, limited to the
// batches in scope. Money is not tied to a batch, so it is always farm-wide.
export function splitRecords(records, scope, range, previous) {
  const ids = new Set(scope.map((batch) => batch.id));
  const pick = (rows = [], window, byBatch = true) => rows.filter((row) => inRange(row, window) && (!byBatch || ids.has(row.batchId)));
  const take = (window) => ({
    eggs: pick(records.eggs, window),
    deaths: pick(records.deaths, window),
    feed: pick(records.feed, window),
    money: pick(records.money, window, false),
  });
  return { current: take(range), previous: take(previous) };
}

// ----- Search -----

export const normalise = (text) => String(text ?? "").toLocaleLowerCase().trim();
export const matches = (query, ...fields) => !query || fields.some((field) => normalise(field).includes(query));

// ----- Headline figures -----

function totals(set) {
  const eggs = sum(set.eggs, "eggs");
  const layers = sum(set.eggs, "layers");
  const income = sum(set.money.filter((row) => row.kind === "income"), "amount");
  const spending = sum(set.money.filter((row) => row.kind === "expenditure"), "amount");
  return {
    eggs,
    laying: layers ? (eggs / layers) * 100 : null,
    deaths: sum(set.deaths, "deaths"),
    feed: sum(set.feed, "kg"),
    income,
    spending,
    net: income - spending,
    hasEggs: set.eggs.length > 0,
    hasMoney: set.money.length > 0,
  };
}

// The change from the previous period: { text, direction } or null when there
// is nothing to compare with. Rates change in points, totals in percent.
function change(current, previous, { points = false } = {}) {
  if (current === null || previous === null || previous === undefined) return null;
  if (points) {
    const diff = current - previous;
    return { direction: Math.sign(Math.round(diff * 10)), text: `${Math.abs(diff).toFixed(1)} pts` };
  }
  if (!previous) return current ? { direction: 1, text: "new" } : { direction: 0, text: "0%" };
  const percent = ((current - previous) / Math.abs(previous)) * 100;
  return { direction: Math.sign(Math.round(percent * 10)), text: `${Math.abs(percent).toFixed(1)}%` };
}

export function headline(split) {
  const now = totals(split.current);
  const before = totals(split.previous);
  return {
    now,
    before,
    changes: {
      eggs: before.hasEggs ? change(now.eggs, before.eggs) : null,
      laying: before.laying === null ? null : change(now.laying, before.laying, { points: true }),
      deaths: change(now.deaths, before.deaths),
      feed: before.feed ? change(now.feed, before.feed) : null,
      income: before.hasMoney ? change(now.income, before.income) : null,
      net: before.hasMoney ? change(now.net, before.net) : null,
    },
  };
}

// ----- Trend chart -----

export const METRICS = [
  { id: "eggs", label: "Eggs collected", unit: "eggs" },
  { id: "laying", label: "Laying rate", unit: "percent" },
  { id: "deaths", label: "Deaths", unit: "birds" },
  { id: "feed", label: "Feed needed", unit: "kg" },
  { id: "income", label: "Income", unit: "leones" },
  { id: "spending", label: "Spending", unit: "leones" },
];

// The periods a range is cut into: days up to a month, weeks up to about six
// months, calendar months beyond.
export function buckets(range) {
  const days = rangeDays(range);
  const list = [];
  if (days <= 31) {
    for (let day = range.from; day <= range.to; day = shiftDate(day, 1)) {
      list.push({ from: day, to: day, label: new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }), axisLabel: shortDate(day) });
    }
    return { size: "day", list };
  }
  if (days <= 190) {
    for (let start = range.from; start <= range.to; start = shiftDate(start, 7)) {
      const end = shiftDate(start, 6) < range.to ? shiftDate(start, 6) : range.to;
      list.push({ from: start, to: end, label: `${shortDate(start)} – ${shortDate(end)}`, axisLabel: shortDate(start) });
    }
    return { size: "week", list };
  }
  for (let start = range.from; start <= range.to;) {
    const end = monthEnd(start) < range.to ? monthEnd(start) : range.to;
    const date = new Date(`${start}T00:00:00`);
    list.push({
      from: start,
      to: end,
      label: date.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
      axisLabel: date.toLocaleDateString(undefined, { month: "short" }),
    });
    start = shiftDate(end, 1);
  }
  return { size: "month", list };
}

function metricValue(metric, set, window) {
  const within = (rows) => rows.filter((row) => inRange(row, window));
  switch (metric) {
    case "eggs": { const rows = within(set.eggs); return rows.length ? sum(rows, "eggs") : null; }
    case "laying": {
      const rows = within(set.eggs);
      const layers = sum(rows, "layers");
      return layers ? Math.round((sum(rows, "eggs") / layers) * 1000) / 10 : null;
    }
    case "deaths": return sum(within(set.deaths), "deaths");
    case "feed": { const rows = within(set.feed); return rows.length ? Math.round(sum(rows, "kg")) : null; }
    case "income": return sum(within(set.money).filter((row) => row.kind === "income"), "amount");
    case "spending": return sum(within(set.money).filter((row) => row.kind === "expenditure"), "amount");
    default: return null;
  }
}

// Labels plus the metric for this period and the previous one, lined up by position.
export function trend(metric, split, range, previous) {
  const now = buckets(range);
  const before = buckets(previous);
  return {
    size: now.size,
    labels: now.list,
    current: now.list.map((bucket) => metricValue(metric, split.current, bucket)),
    previous: now.list.map((_, index) => (before.list[index] ? metricValue(metric, split.previous, before.list[index]) : null)),
  };
}

// ----- By bird type (ring chart) -----

export const SHARE_METRICS = [
  { id: "birds", label: "Live birds" },
  { id: "deaths", label: "Deaths" },
  { id: "feed", label: "Feed needed" },
];

export function shareByType(metric, scope, split, types) {
  const typeOf = new Map(scope.map((batch) => [batch.id, batch.birdType]));
  return types.map((type) => {
    let value = 0;
    if (metric === "birds") value = sum(scope.filter((batch) => batch.birdType === type && batch.status === "active"), "alive");
    if (metric === "deaths") value = sum(split.current.deaths.filter((row) => typeOf.get(row.batchId) === type), "deaths");
    if (metric === "feed") value = Math.round(sum(split.current.feed.filter((row) => typeOf.get(row.batchId) === type), "kg"));
    return { key: type, label: type, value };
  });
}

// ----- Losses -----

export function lossesByCause(split, query) {
  const groups = new Map();
  for (const row of split.current.deaths) {
    const key = normalise(row.cause);
    const entry = groups.get(key) ?? { label: row.cause, value: 0 };
    entry.value += Number(row.deaths) || 0;
    groups.set(key, entry);
  }
  const all = [...groups.values()].sort((a, b) => b.value - a.value);
  const total = sum(all, "value");
  return { total, rows: all.filter((row) => matches(query, row.label)) };
}

// ----- Batches -----

export const BATCH_SORTS = [
  { id: "alive", label: "Live birds" },
  { id: "survival", label: "Survival" },
  { id: "laying", label: "Laying rate" },
  { id: "deaths", label: "Deaths" },
];

export function batchRows(scope, split, sortBy, query) {
  return scope
    .filter((batch) => batch.status === "active")
    .map((batch) => {
      const eggs = split.current.eggs.filter((row) => row.batchId === batch.id);
      const layers = sum(eggs, "layers");
      return {
        ...batch,
        label: batchLabel(batch),
        survival: batch.initialCount ? Math.floor((batch.alive / batch.initialCount) * 100) : 0,
        periodDeaths: sum(split.current.deaths.filter((row) => row.batchId === batch.id), "deaths"),
        periodEggs: sum(eggs, "eggs"),
        laying: layers ? Math.round((sum(eggs, "eggs") / layers) * 100) : null,
      };
    })
    .filter((batch) => matches(query, batch.label, batch.birdType, `${batch.ageWeeks} weeks`))
    .sort((a, b) => {
      if (sortBy === "survival") return b.survival - a.survival;
      if (sortBy === "laying") return (b.laying ?? -1) - (a.laying ?? -1);
      if (sortBy === "deaths") return b.periodDeaths - a.periodDeaths;
      return b.alive - a.alive;
    });
}

// ----- Flock summary (as of today, for the batches in scope) -----

export function flockSummary(scope, records) {
  const active = scope.filter((batch) => batch.status === "active");
  const ids = new Set(active.map((batch) => batch.id));
  const lastFeedDay = records.feed.filter((row) => ids.has(row.batchId)).reduce((latest, row) => (row.date > latest ? row.date : latest), "");
  const vaccines = records.vaccines.filter((item) => ids.has(item.batchId));
  const given = vaccines.filter((item) => item.status === "done").length;
  return {
    batches: active.length,
    registered: sum(active, "initialCount"),
    alive: sum(active, "alive"),
    deaths: sum(active, "deaths"),
    layers: sum(active.filter((batch) => batch.birdType === "Layers"), "alive"),
    feedPerDay: sum(records.feed.filter((row) => ids.has(row.batchId) && row.date === lastFeedDay), "kg"),
    feedDay: lastFeedDay,
    vaccinesGiven: vaccines.length ? Math.round((given / vaccines.length) * 100) : null,
  };
}

// ----- Vaccine alerts: overdue first, then due this week -----

export function vaccineAlerts(scope, records, today, query) {
  const byId = new Map(scope.filter((batch) => batch.status === "active").map((batch) => [batch.id, batch]));
  return records.vaccines
    .filter((item) => byId.has(item.batchId) && (item.status === "overdue" || item.status === "due"))
    .map((item) => {
      const batch = byId.get(item.batchId);
      const offset = item.dueAgeDays - batch.ageAtArrivalWeeks * 7;
      const dueDate = offset < 0 ? null : shiftDate(batch.arrivalDate, offset);
      return { ...item, batch, batchText: batchLabel(batch), dueDate, daysLate: dueDate ? daysBetween(dueDate, today) : null };
    })
    .filter((item) => matches(query, item.name, item.batchText, item.ageLabel))
    .sort((a, b) => (a.status === b.status ? (b.daysLate ?? 0) - (a.daysLate ?? 0) : a.status === "overdue" ? -1 : 1));
}

// ----- Money -----

export function categoryTotals(split, kind, query) {
  const groups = new Map();
  for (const row of split.current.money.filter((item) => item.kind === kind)) {
    const key = normalise(row.category);
    const entry = groups.get(key) ?? { label: row.category, value: 0 };
    entry.value += Number(row.amount) || 0;
    groups.set(key, entry);
  }
  return [...groups.values()].filter((row) => matches(query, row.label)).sort((a, b) => b.value - a.value);
}

// Profit for each month of a year: [{ label, axisLabel, income, spending, value }].
export function monthlyProfit(records, year, today) {
  const lastMonth = year === Number(today.slice(0, 4)) ? Number(today.slice(5, 7)) : 12;
  return Array.from({ length: 12 }, (_, index) => {
    const key = `${year}-${String(index + 1).padStart(2, "0")}`;
    const rows = (records?.money ?? []).filter((row) => row.date.startsWith(key));
    const income = sum(rows.filter((row) => row.kind === "income"), "amount");
    const spending = sum(rows.filter((row) => row.kind === "expenditure"), "amount");
    const date = new Date(year, index, 1);
    return {
      label: date.toLocaleDateString(undefined, { month: "long", year: "numeric" }) + (index + 1 === lastMonth && year === Number(today.slice(0, 4)) ? " (so far)" : ""),
      axisLabel: date.toLocaleDateString(undefined, { month: "short" }),
      income,
      spending,
      value: index + 1 > lastMonth ? null : income - spending,
    };
  });
}

// ----- Recent records -----

export function recentRecords(scope, split, query, limit = 6) {
  const byId = new Map(scope.map((batch) => [batch.id, batch]));
  const items = [
    ...split.current.eggs.map((row) => ({ kind: "eggs", date: row.date, title: `${row.eggs.toLocaleString()} eggs collected`, detail: batchLabel(byId.get(row.batchId)), value: row.layers ? `${Math.round((row.eggs / row.layers) * 100)}% laying` : "" })),
    ...split.current.deaths.map((row) => ({ kind: "deaths", date: row.date, title: `${row.deaths} ${row.deaths === 1 ? "death" : "deaths"} · ${row.cause}`, detail: batchLabel(byId.get(row.batchId)), value: "" })),
    ...split.current.money.map((row) => ({ kind: row.kind, date: row.date, title: row.category, detail: row.kind === "income" ? "Income" : "Spending", amount: row.amount })),
  ];
  return items
    .filter((item) => matches(query, item.title, item.detail))
    .sort((a, b) => b.date.localeCompare(a.date) || a.kind.localeCompare(b.kind))
    .slice(0, limit);
}
