import assert from "node:assert/strict";
import { test } from "node:test";
import { buildDashboard, productionStatus, summarizeBatches, withProductionPercent } from "../src/modules/analysis/analysis.service.js";
import { buildFeedPlan } from "../src/modules/feeding/feeding.service.js";

const batch = (birdType, initialCount, deaths, ageWeeks = 20) => ({
  id: `${birdType}-${initialCount}`,
  birdType,
  initialCount,
  deaths,
  alive: initialCount - deaths,
  ageWeeks,
  arrivalDate: "2026-01-01",
});

test("summarizeBatches totals the farm and each bird type", () => {
  const totals = summarizeBatches([batch("Layers", 200, 10), batch("Broilers", 100, 0)]);
  assert.deepEqual(totals, {
    registered: 300,
    deaths: 10,
    available: 290,
    layersPresent: 190,
    byType: { Broilers: 100, Layers: 190, Noilers: 0 },
  });
});

test("production status thresholds", () => {
  assert.equal(productionStatus(80), "good");
  assert.equal(productionStatus(79), "warning");
  assert.equal(productionStatus(50), "warning");
  assert.equal(productionStatus(49), "danger");
});

test("the dashboard passes on this month's eggs", () => {
  const feedPlan = buildFeedPlan([batch("Layers", 200, 10, 24)]);
  const eggsThisMonth = { from: "2026-12-01", to: "2026-12-20", eggs: 3500, days: 19 };
  const dashboard = buildDashboard({ latestEggDay: undefined, eggsThisMonth, feedPlan, vaccinations: { completed: 1, total: 11 } });
  assert.deepEqual(dashboard.eggsThisMonth, eggsThisMonth);
  assert.equal(buildDashboard({ feedPlan, vaccinations: { completed: 0, total: 0 } }).eggsThisMonth, null);
  const feedThisMonth = { from: "2026-12-01", to: "2026-12-20", total: 1250.5, days: 20 };
  assert.deepEqual(buildDashboard({ feedThisMonth, feedPlan, vaccinations: { completed: 0, total: 0 } }).feedThisMonth, feedThisMonth);
});

test("the dashboard leaves out money when finance is not given", () => {
  const feedPlan = buildFeedPlan([batch("Layers", 200, 10, 24)]);
  const dashboard = buildDashboard({ latestEggDay: undefined, feedPlan, vaccinations: { completed: 1, total: 11 } });
  assert.equal(dashboard.latestEggDay, null);
  assert.equal(dashboard.finance, null);
  assert.deepEqual(dashboard.feed, { total: 22.8, birds: 190 });
});
