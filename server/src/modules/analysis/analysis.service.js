// Farm figures for the summary tiles and the dashboard.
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
