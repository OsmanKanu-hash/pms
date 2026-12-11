// Rules for feed formulas. A formula and its ingredients are saved together.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import * as repository from "./formulas.repository.js";

export function list() {
  return repository.list();
}

function assertIngredientsValid(ingredients) {
  const names = ingredients.map((ingredient) => ingredient.name.toLowerCase());
  if (new Set(names).size !== names.length) {
    throw AppError.badRequest("Each ingredient can appear only once in a formula.");
  }
  const total = ingredients.reduce((sum, ingredient) => sum + ingredient.percent, 0);
  if (Math.abs(total - 100) > 0.01) {
    throw AppError.badRequest(`The ingredients must add up to 100%. They currently add up to ${Number(total.toFixed(2))}%.`);
  }
}

export function create(data) {
  assertIngredientsValid(data.ingredients);
  return withTransaction(async (client) => {
    const id = await repository.insert(data, client);
    await repository.replaceIngredients(id, data.ingredients, client);
    return repository.findById(id, client);
  });
}

export function update(id, data) {
  assertIngredientsValid(data.ingredients);
  return withTransaction(async (client) => {
    if (!(await repository.update(id, data, client))) throw AppError.notFound("Formula not found.");
    await repository.replaceIngredients(id, data.ingredients, client);
    return repository.findById(id, client);
  });
}

export async function remove(id) {
  if (!(await repository.remove(id))) throw AppError.notFound("Formula not found.");
}
