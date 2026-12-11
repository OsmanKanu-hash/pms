import assert from "node:assert/strict";
import { test } from "node:test";
import { buildFeedPlan, dailyFeedGrams } from "../src/modules/feeding/feeding.service.js";

const batch = (birdType, alive, ageWeeks, id = `${birdType}-${ageWeeks}`) => ({ id, birdType, alive, ageWeeks, arrivalDate: "2026-01-01" });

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
