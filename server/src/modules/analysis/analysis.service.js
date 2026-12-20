// Farm figures for the summary tiles, dashboard and analysis page.
// Pure functions: the controller gathers the data, these turn it into figures.
// Values are raw numbers; the client formats them for display.
import { BIRD_TYPES } from "../../../../shared/permissions.js";

// batches: described batches (with initialCount, deaths and alive).
export function summarizeBatches(batches = []) {
  const sum = (items, key) => items.reduce((total, item) => total + item[key], 0);
  const byType = Object.fromEntries(BIRD_TYPES.map((type) => [type, sum(batches.filter((batch) => batch.birdType === type), "alive")]));
  return {
    registered: sum(batches, "initialCount"),
    deaths: sum(batches, "deaths"),
    available: sum(batches, "alive"),
    layersPresent: byType.Layers,
    byType,
  };
}

export function productionStatus(percent) {
  if (percent >= 80) return "good";
  if (percent >= 50) return "warning";
  return "danger";
}

// rows: [{ date, eggs, layers }] -> adds the production percentage.
export function withProductionPercent(rows = []) {
  return rows.map((day) => ({ ...day, percent: day.layers ? Math.round((day.eggs / day.layers) * 100) : 0 }));
}

function eggProductionCard(eggDays) {
  if (!eggDays.length) {
    return { key: "eggProduction", label: "Egg production", value: null, unit: "percent", status: "warning", note: "Record eggs to see production" };
  }
  const average = Math.round(eggDays.reduce((sum, day) => sum + day.percent, 0) / eggDays.length);
  const note = average >= 80 ? "Good production level" : average >= 50 ? "Production needs attention" : "Low production level";
  return { key: "eggProduction", label: "Egg production", value: average, unit: "percent", status: productionStatus(average), note };
}

function mortalityCard(totals) {
  const rate = totals.registered ? Number(((totals.deaths / totals.registered) * 100).toFixed(1)) : 0;
  const [status, note] = rate <= 2 ? ["good", "Good survival level"] : rate <= 5 ? ["warning", "Monitor health closely"] : ["danger", "High mortality risk"];
  return { key: "mortalityRate", label: "Mortality rate", value: rate, unit: "percent", status, note };
}

function vaccineCard(vaccinations) {
  const percent = vaccinations.total ? Math.round((vaccinations.completed / vaccinations.total) * 100) : 0;
  return {
    key: "vaccines",
    label: "Vaccines completed",
    value: percent,
    unit: "percent",
    status: percent >= 80 ? "good" : percent >= 50 ? "warning" : "danger",
    note: vaccinations.total
      ? `${vaccinations.completed} of ${vaccinations.total} tasks across active batches`
      : "Register birds to start a schedule",
  };
}

function feedCard(feedPlan) {
  const hasFeed = feedPlan.total > 0;
  return {
    key: "feed",
    label: "Daily feed need",
    value: feedPlan.total,
    unit: "kg",
    status: hasFeed ? "good" : "danger",
    note: hasFeed ? "Calculated from available birds" : "Register birds to calculate feed",
  };
}

function financeCards(finance) {
  return [
    {
      key: "income",
      label: "Total income",
      value: finance.totalIncome,
      unit: "leones",
      status: finance.totalIncome > 0 ? "good" : "warning",
      note: "Income recorded in Leones",
    },
    {
      key: "expenditure",
      label: "Total expenditures",
      value: finance.totalExpenditure,
      unit: "leones",
      status: finance.totalExpenditure > 0 ? "warning" : "good",
      note: "Recorded farm spending in Leones",
    },
    {
      key: "netProfit",
      label: finance.netProfit >= 0 ? "Net profit" : "Net loss",
      value: Math.abs(finance.netProfit),
      unit: "leones",
      status: finance.netProfit > 0 ? "good" : finance.netProfit < 0 ? "danger" : "warning",
      note: "Income minus expenditures",
    },
  ];
}

// eggDays: newest first, with percent. finance: transaction summary, or null
// when the user may not see money.
export function buildAnalysis({ batches = [], eggDays = [], causes = [], vaccinations = { completed: 0, total: 0 }, feedPlan, finance = null }) {
  const totals = summarizeBatches(batches);
  const cards = [eggProductionCard(eggDays), mortalityCard(totals), vaccineCard(vaccinations), feedCard(feedPlan)];
  if (finance) cards.push(...financeCards(finance));

  return {
    cards,
    // The last 7 recorded days, oldest first so the chart reads left to right in time.
    eggDays: eggDays
      .slice(0, 7)
      .reverse()
      .map((day) => ({ ...day, status: productionStatus(day.percent) })),
    birdsByType: batches.length ? BIRD_TYPES.map((type) => ({ label: type, value: totals.byType[type] })) : [],
    deathsByCause: causes,
    incomeByCategory: finance?.incomeByCategory ?? [],
    expenditureByCategory: finance?.expenditureByCategory ?? [],
  };
}

// latestEggDay: the newest day with percent, or undefined.
// eggsThisMonth: { from, to, eggs, days } for the current month so far, or undefined.
// feedThisMonth: { from, to, total, days } feed needed this month so far (kg), or undefined.
export function buildDashboard({ latestEggDay, eggsThisMonth, feedThisMonth, feedPlan, vaccinations, finance = null }) {
  return {
    latestEggDay: latestEggDay ?? null,
    eggsThisMonth: eggsThisMonth ?? null,
    feedThisMonth: feedThisMonth ?? null,
    feed: { total: feedPlan.total, birds: feedPlan.birds },
    vaccinations,
    finance: finance && {
      totalIncome: finance.totalIncome,
      totalExpenditure: finance.totalExpenditure,
      netProfit: finance.netProfit,
    },
  };
}
