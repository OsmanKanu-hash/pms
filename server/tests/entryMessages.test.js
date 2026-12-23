import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "../src/utils/AppError.js";
import { messages } from "../src/utils/entryMessages.js";

test("forField names the field the form should mark", () => {
  const error = AppError.forField("eggs", "Too many.", 409);
  assert.equal(error.status, 409);
  assert.deepEqual(error.details, [{ field: "eggs", message: "Too many." }]);
});

test("messages give the figures and a number that would be accepted", () => {
  assert.equal(messages.moreEggsThanLayers(1200, 1094, "2026-12-05"), "Only 1,094 layers were alive on Dec 5, 2026, too few for 1,200 eggs. Enter 1,094 or fewer, or check the date.");
  assert.equal(messages.moreDeathsThanBirds(1), "Only 1 bird is left in this batch. Enter 1.");
  assert.match(messages.moreDeathsThanBirds(0), /already recorded as dead/);
  // 95 eggs with 94 alive: one bird short.
  const conflict = { recordedOn: "2026-03-01", eggs: 95, alive: 94 };
  assert.match(messages.tooFewForEggs(conflict, 100), /Enter 101 or more birds/);
  assert.match(messages.deathsBelowEggs(conflict, 6), /Enter 5 or fewer, check the date, or correct/);
  assert.match(messages.deathsBelowEggs(conflict, 1), /that day\. Check the date, or correct/);
});

test("the formula message says how much to add or take away", () => {
  assert.match(messages.sharesNotWhole(97), /97%\. Add 3%/);
  assert.match(messages.sharesNotWhole(100.5), /100\.5%\. Take away 0\.5%/);
});
