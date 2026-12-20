import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAnalysis, buildDashboard, productionStatus, summarizeBatches, withProductionPercent } from "../src/modules/analysis/analysis.service.js";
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

const card = (analysis, key) => analysis.cards.find((item) => item.key === key);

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

test("an empty farm gives sensible cards and no charts", () => {
  const analysis = buildAnalysis({ feedPlan: buildFeedPlan([]) });
  assert.equal(card(analysis, "eggProduction").value, null);
  assert.equal(card(analysis, "mortalityRate").value, 0);
  assert.equal(card(analysis, "vaccines").note, "Register birds to start a schedule");
  assert.equal(card(analysis, "feed").status, "danger");
  assert.equal(analysis.cards.length, 4, "no finance cards without finance data");
  assert.deepEqual(analysis.birdsByType, []);
  assert.deepEqual(analysis.eggDays, []);
});

test("egg production averages the recorded days and charts the last 7 oldest first", () => {
  const days = withProductionPercent(
    Array.from({ length: 9 }, (_, index) => ({ date: `2026-03-${String(20 - index).padStart(2, "0")}`, eggs: 90 - index, layers: 100 })),
  );
  const analysis = buildAnalysis({ eggDays: days, feedPlan: buildFeedPlan([]) });
  assert.equal(card(analysis, "eggProduction").value, 86); // (90 + ... + 82) / 9
  assert.equal(analysis.eggDays.length, 7);
  assert.equal(analysis.eggDays[0].date, "2026-03-14");
  assert.equal(analysis.eggDays[6].date, "2026-03-20");
  assert.equal(analysis.eggDays[6].status, "good");
});

test("mortality rate thresholds", () => {
  const rate = (deaths) => card(buildAnalysis({ batches: [batch("Layers", 1000, deaths)], feedPlan: buildFeedPlan([]) }), "mortalityRate");
  assert.equal(rate(20).status, "good");
  assert.equal(rate(33).value, 3.3);
  assert.equal(rate(33).status, "warning");
  assert.equal(rate(60).status, "danger");
});

test("finance cards show net profit, or net loss as a positive amount", () => {
  const finance = (income, spent) => ({ totalIncome: income, totalExpenditure: spent, netProfit: income - spent, incomeByCategory: [], expenditureByCategory: [] });
  const profit = card(buildAnalysis({ feedPlan: buildFeedPlan([]), finance: finance(2500, 900) }), "netProfit");
  assert.deepEqual([profit.label, profit.value, profit.status], ["Net profit", 1600, "good"]);
  const loss = card(buildAnalysis({ feedPlan: buildFeedPlan([]), finance: finance(100, 400) }), "netProfit");
  assert.deepEqual([loss.label, loss.value, loss.status], ["Net loss", 300, "danger"]);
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
