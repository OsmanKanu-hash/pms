// Aggregate queries for the dashboard and analysis page.
import { db } from "../../config/db.js";

// Eggs and layers per day across all layer batches, newest day first.
export async function eggDays({ limit = null } = {}, exec = db) {
  const { rows } = await exec.query(
    `select recorded_on as date, sum(eggs)::int as eggs, sum(layers_alive_on_date)::int as layers
       from egg_records
      group by recorded_on
      order by recorded_on desc
      limit $1`,
    [limit],
  );
  return rows;
}

// Deaths per cause, largest first. "Heat stress" and "heat stress" are one cause.
export async function deathsByCause(exec = db) {
  const { rows } = await exec.query(
    `select min(trim(cause)) as label, sum(deaths)::int as value
       from mortality_records
      group by lower(trim(cause))
      order by sum(deaths) desc, min(trim(cause))`,
  );
  return rows;
}
