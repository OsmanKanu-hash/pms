// SQL for feed formulas and their ingredients.
import { db } from "../../config/db.js";

const SELECT = `
  select f.id, f.stage, f.age_range as "ageRange",
         coalesce(
           json_agg(json_build_object('name', i.name, 'percent', i.percent) order by i.sort_order, i.name)
             filter (where i.id is not null),
           '[]'
         ) as ingredients
    from feed_formulas f
    left join formula_ingredients i on i.formula_id = f.id`;

export async function list(exec = db) {
  const { rows } = await exec.query(`${SELECT} group by f.id order by f.created_at, f.stage`);
  return rows;
}

export async function findById(id, exec = db) {
  const { rows } = await exec.query(`${SELECT} where f.id = $1 group by f.id`, [id]);
  return rows[0] ?? null;
}

export async function insert({ stage, ageRange }, exec = db) {
  const { rows } = await exec.query("insert into feed_formulas (stage, age_range) values ($1, $2) returning id", [stage, ageRange]);
  return rows[0].id;
}

export async function update(id, { stage, ageRange }, exec = db) {
  const { rowCount } = await exec.query("update feed_formulas set stage = $2, age_range = $3 where id = $1", [id, stage, ageRange]);
  return rowCount > 0;
}

export async function replaceIngredients(formulaId, ingredients, exec = db) {
  await exec.query("delete from formula_ingredients where formula_id = $1", [formulaId]);
  for (const [index, ingredient] of ingredients.entries()) {
    await exec.query(
      "insert into formula_ingredients (formula_id, name, percent, sort_order) values ($1, $2, $3, $4)",
      [formulaId, ingredient.name, ingredient.percent, index],
    );
  }
}

export async function remove(id, exec = db) {
  const { rowCount } = await exec.query("delete from feed_formulas where id = $1", [id]);
  return rowCount > 0;
}
