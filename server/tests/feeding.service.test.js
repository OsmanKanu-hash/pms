import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFeedPlan, dailyFeedGrams, feedByDay, feedForPeriod } from "../src/modules/feeding/feeding.service.js";

const batch = (birdType, alive, ageWeeks, id = `${birdType}-${ageWeeks}`) => ({ id, birdType, alive, ageWeeks, arrivalDate: "2026-01-01" });

test("feedForPeriod adds up each day from arrival, with that day's birds and age", () => {
  // 100 layers, 20 weeks old on arrival (120 g a day), arriving on the 10th; 10 die on the 11th.
  const layers = { id: "a", birdType: "Layers", initialCount: 100, arrivalDate: "2026-12-10", ageAtArrivalWeeks: 20 };
  const deaths = [{ batchId: "a", recordedOn: "2026-12-11", deaths: 10 }, { batchId: "a", recordedOn: "2026-12-30", deaths: 50 }];
  // Dec 10: 100 x 120 g = 12 kg; Dec 11: 90 x 120 g = 10.8 kg. The death after "to" is not counted.
  assert.deepEqual(feedForPeriod([layers], deaths, "2026-12-01", "2026-12-11"), { total: 22.8, days: 11 });
});

test("feedByDay gives each batch's feed for each day it had birds", () => {
  const layers = { id: "a", birdType: "Layers", initialCount: 100, arrivalDate: "2026-12-10", ageAtArrivalWeeks: 20 };
  const rows = feedByDay([layers], [{ batchId: "a", recordedOn: "2026-12-11", deaths: 100 }], "2026-12-09", "2026-12-12");
  // Not before arrival, and none once every bird has died.
  assert.deepEqual(rows, [{ batchId: "a", date: "2026-12-10", kg: 12 }]);
});

test("feedForPeriod follows a batch into its next age band", () => {
  // Broilers 2 weeks old on Dec 1 (35 g); from Dec 8 they are 3 weeks old (95 g).
  const broilers = { id: "b", birdType: "Broilers", initialCount: 10, arrivalDate: "2026-11-01", ageAtArrivalWeeks: 0 };
  const plan = feedForPeriod([{ ...broilers, arrivalDate: "2026-11-17" }], [], "2026-12-01", "2026-12-08");
  // Nov 17 + 14 days = Dec 1 (2 weeks): Dec 1-7 at 35 g, Dec 8 at 95 g -> 10 x (7 x 35 + 95) g = 3.4 kg.
  assert.equal(plan.total, 3.4);
  assert.equal(feedForPeriod([], [], "2026-12-01", "2026-12-08").total, 0);
});

test("dailyFeedGrams follows each bird type's age bands", () => {
  assert.deepEqual([2, 3, 5, 6].map((age) => dailyFeedGrams("Broilers", age)), [35, 95, 95, 145]);
  assert.deepEqual([4, 5, 12, 13].map((age) => dailyFeedGrams("Noilers", age)), [45, 85, 85, 115]);
  assert.deepEqual([6, 7, 17, 18].map((age) => dailyFeedGrams("Layers", age)), [45, 80, 80, 120]);
});

test("an empty farm needs no feed", () => {
  const plan = buildFeedPlan([]);
  assert.equal(plan.total, 0);
  assert.equal(plan.birds, 0);
  assert.deepEqual(plan.rows, []);
});

test("a mixed flock is calculated batch by batch, not as one bird type", () => {
  const plan = buildFeedPlan([batch("Layers", 190, 24), batch("Broilers", 100, 3)]);
  // 190 x 120 g = 22.8 kg, 100 x 95 g = 9.5 kg
  assert.equal(plan.rows[0].total, 22.8);
  assert.equal(plan.rows[1].total, 9.5);
  assert.equal(plan.total, 32.3);
  assert.equal(plan.birds, 290);
});

test("the day is split 36% / 28% / 36% and the parts add up", () => {
  const plan = buildFeedPlan([batch("Layers", 1000, 20)]); // 120 kg
  assert.equal(plan.morning, 43.2);
  assert.equal(plan.afternoon, 33.6);
  assert.equal(plan.evening, 43.2);
  assert.equal(Math.round((plan.morning + plan.afternoon + plan.evening) * 1000) / 1000, plan.total);
});

test("batches with no birds left are left out", () => {
  const plan = buildFeedPlan([batch("Layers", 0, 20), batch("Noilers", 10, 8)]);
  assert.equal(plan.rows.length, 1);
  assert.equal(plan.rows[0].batch.birdType, "Noilers");
});
