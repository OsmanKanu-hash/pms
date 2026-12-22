import assert from "node:assert/strict";
import { test } from "node:test";
import { batchName, changesBetween, fields, money, shortDate, summaries } from "../src/modules/audit/audit.describe.js";

const egg = { batchArrivalDate: "2026-01-05", recordedOn: "2026-12-20", eggs: 412, layersAliveOnDate: 470 };

test("shortDate, money and batchName read like the client", () => {
  assert.equal(shortDate("2026-12-20"), "Dec 20, 2026");
  assert.equal(shortDate("2026-01-05T00:00:00.000Z"), "Jan 5, 2026");
  assert.equal(shortDate(null), "");
  assert.equal(money(1576000), "Le 1,576,000");
  assert.equal(batchName("Broilers", "2026-03-01"), "Broilers · arrived Mar 1, 2026");
});

test("changesBetween lists every field, with only \"to\", for something added", () => {
  assert.deepEqual(changesBetween(null, fields.eggs(egg)), [
    { field: "Batch", to: "Layers · arrived Jan 5, 2026" },
    { field: "Date", to: "Dec 20, 2026" },
    { field: "Eggs", to: "412" },
    { field: "Layers alive that day", to: "470" },
  ]);
});

test("changesBetween lists every field, with only \"from\", for something deleted", () => {
  const changes = changesBetween(fields.transaction({ recordedOn: "2026-12-01", category: "Wages", amount: 250000 }), null);
  assert.deepEqual(changes, [
    { field: "Date", from: "Dec 1, 2026" },
    { field: "Category", from: "Wages" },
    { field: "Amount", from: "Le 250,000" },
  ]);
});

test("changesBetween keeps only the fields an edit changed", () => {
  const before = fields.eggs(egg);
  const after = fields.eggs({ ...egg, eggs: 400 });
  assert.deepEqual(changesBetween(before, after), [{ field: "Eggs", from: "412", to: "400" }]);
  assert.deepEqual(changesBetween(before, fields.eggs({ ...egg })), []);
});

test("a formula's ingredients are compared as one line", () => {
  const formula = { stage: "Grower", ageRange: "Week 7-17", ingredients: [{ name: "Maize", percent: 52 }, { name: "Fish meal", percent: 48 }] };
  const changed = { ...formula, ingredients: [{ name: "Maize", percent: 50 }, { name: "Fish meal", percent: 50 }] };
  assert.deepEqual(changesBetween(fields.formula(formula), fields.formula(changed)), [
    { field: "Ingredients", from: "Maize 52%, Fish meal 48%", to: "Maize 50%, Fish meal 50%" },
  ]);
});

test("summaries name the record in words", () => {
  assert.equal(summaries.eggs.create(egg), "Recorded 412 eggs for Layers · arrived Jan 5, 2026 on Dec 20, 2026");
  assert.equal(
    summaries.mortality.create({ deaths: 1, cause: "Heat stress", birdType: "Broilers", batchArrivalDate: "2026-11-02", recordedOn: "2026-12-03" }),
    "Recorded 1 death (Heat stress) in Broilers · arrived Nov 2, 2026 on Dec 3, 2026",
  );
  assert.equal(
    summaries.transaction.create({ kind: "expenditure", amount: 90000, category: "Drugs", recordedOn: "2026-12-10" }),
    "Recorded an expense of Le 90,000 (Drugs) on Dec 10, 2026",
  );
  assert.equal(summaries.user.create({ name: "Hawa Turay", role: "finance" }), "Added Hawa Turay to the team as Finance Officer");
  assert.equal(
    summaries.vaccination({ name: "Newcastle", ageLabel: "Day 7" }, { birdType: "Layers", arrivalDate: "2026-01-05" }, false),
    "Marked Newcastle (Day 7) as not given for Layers · arrived Jan 5, 2026",
  );
});
