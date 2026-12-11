import assert from "node:assert/strict";
import { test } from "node:test";
import { currentAgeDays, currentAgeWeeks, daysBetween, isFutureDate, isValidDate, todayString } from "../src/utils/dates.js";

test("isValidDate accepts real dates only", () => {
  assert.equal(isValidDate("2026-02-28"), true);
  assert.equal(isValidDate("2026-02-30"), false);
  assert.equal(isValidDate("28/02/2026"), false);
  assert.equal(isValidDate(20260228), false);
});

test("daysBetween counts whole days in both directions", () => {
  assert.equal(daysBetween("2026-01-01", "2026-01-08"), 7);
  assert.equal(daysBetween("2026-03-01", "2026-02-28"), -1);
});

test("batch age advances from the arrival date", () => {
  const batch = { arrivalDate: "2026-01-01", ageAtArrivalWeeks: 2 };
  assert.equal(currentAgeDays(batch, "2026-01-01"), 14);
  assert.equal(currentAgeDays(batch, "2026-01-11"), 24);
  assert.equal(currentAgeWeeks(batch, "2026-01-11"), 3);
});

test("isFutureDate allows today and one day of slack", () => {
  assert.equal(isFutureDate("2026-06-10", "2026-06-10"), false);
  assert.equal(isFutureDate("2026-06-11", "2026-06-10"), false);
  assert.equal(isFutureDate("2026-06-12", "2026-06-10"), true);
});

test("todayString formats the local date", () => {
  assert.equal(todayString(new Date(2026, 0, 5)), "2026-01-05");
});
