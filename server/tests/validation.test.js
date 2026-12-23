import assert from "node:assert/strict";
import { test } from "node:test";
import { batchSchema } from "../src/modules/batches/batches.schema.js";
import { createTransactionSchema } from "../src/modules/transactions/transactions.schema.js";
import { createUserSchema, updateUserSchema } from "../src/modules/users/users.schema.js";

const problem = (schema, value) => {
  const result = schema.safeParse(value);
  return result.success ? "" : result.error.issues[0].message;
};
const batch = { birdType: "Layers", initialCount: 5, arrivalDate: "2026-01-01", ageAtArrivalWeeks: 0 };
const income = { kind: "income", recordedOn: "2026-01-01", category: "Eggs", amount: 1 };
const user = { name: "Amina", email: "amina@example.com", role: "viewer", password: "blue hen 42" };

test("dates before 2000 are refused as a mistyped year", () => {
  assert.match(problem(batchSchema, { ...batch, arrivalDate: "0202-01-01" }), /before 2000/);
  assert.match(problem(createTransactionSchema, { ...income, recordedOn: "1999-12-31" }), /before 2000/);
  assert.equal(problem(batchSchema, { ...batch, arrivalDate: "2000-01-01" }), "");
});

test("amounts keep to two decimal places and are never rounded silently", () => {
  for (const amount of [0.001, 1.239, 0.015]) assert.match(problem(createTransactionSchema, { ...income, amount }), /two decimal places/);
  for (const amount of [0.01, 0.07, 1.1, 1.15, 19.99, 250000, 123456789012.34, 999999999999]) {
    assert.equal(problem(createTransactionSchema, { ...income, amount }), "", String(amount));
  }
});

test("new passwords need 8 characters, a letter and a number, and not a common choice", () => {
  assert.match(problem(createUserSchema, { ...user, password: "hen42" }), /8 characters/);
  for (const password of ["12345678", "        ", "chickens"]) assert.match(problem(createUserSchema, { ...user, password }), /letter and one number/);
  assert.match(problem(createUserSchema, { ...user, password: "Password123" }), /easy to guess/);
  assert.equal(problem(createUserSchema, user), "");
});

test("editing a team member: a blank password is kept, a weak one is refused", () => {
  const edit = { name: "Amina", role: "viewer" };
  assert.equal(problem(updateUserSchema, edit), "");
  assert.equal(problem(updateUserSchema, { ...edit, password: "" }), "");
  assert.notEqual(problem(updateUserSchema, { ...edit, password: "12345678" }), "");
});
