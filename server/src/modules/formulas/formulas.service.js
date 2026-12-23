// Rules for feed formulas. A formula and its ingredients are saved together.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { messages } from "../../utils/entryMessages.js";
import { changesBetween, fields, summaries } from "../audit/audit.describe.js";
import * as audit from "../audit/audit.service.js";
import * as repository from "./formulas.repository.js";

export function list() {
  return repository.list();
}

function assertIngredientsValid(ingredients) {
  const names = ingredients.map((ingredient) => ingredient.name.toLowerCase());
  const repeated = ingredients.find((ingredient, index) => names.indexOf(ingredient.name.toLowerCase()) !== index);
  if (repeated) throw AppError.forField("ingredients", messages.repeatedIngredient(repeated.name));
  const total = ingredients.reduce((sum, ingredient) => sum + ingredient.percent, 0);
  if (Math.abs(total - 100) > 0.01) {
    throw AppError.forField("ingredients", messages.sharesNotWhole(total));
  }
}

export function create(data, user) {
  assertIngredientsValid(data.ingredients);
  return withTransaction(async (client) => {
    const id = await repository.insert(data, client);
    await repository.replaceIngredients(id, data.ingredients, client);
    const formula = await repository.findById(id, client);
    await audit.record(user, {
      action: "create", area: "formula", recordId: id,
      summary: summaries.formula.create(formula), changes: changesBetween(null, fields.formula(formula)),
    }, client);
    return formula;
  });
}

export function update(id, data, user) {
  assertIngredientsValid(data.ingredients);
  return withTransaction(async (client) => {
    const before = await repository.findById(id, client);
    if (!before || !(await repository.update(id, data, client))) throw AppError.notFound("Formula not found.");
    await repository.replaceIngredients(id, data.ingredients, client);
    const after = await repository.findById(id, client);
    await audit.record(user, {
      action: "update", area: "formula", recordId: id,
      summary: summaries.formula.update(after), changes: changesBetween(fields.formula(before), fields.formula(after)),
    }, client);
    return after;
  });
}

export function remove(id, user) {
  return withTransaction(async (client) => {
    const formula = await repository.findById(id, client);
    if (!formula || !(await repository.remove(id, client))) throw AppError.notFound("Formula not found.");
    await audit.record(user, {
      action: "delete", area: "formula", recordId: id,
      summary: summaries.formula.delete(formula), changes: changesBetween(fields.formula(formula), null),
    }, client);
  });
}
