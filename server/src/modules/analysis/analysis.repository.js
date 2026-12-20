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

// Eggs collected from `from` to `to` (inclusive) across all batches.
export async function eggsBetween(from, to, exec = db) {
  const { rows } = await exec.query(
    `select coalesce(sum(eggs), 0)::int as eggs, count(distinct recorded_on)::int as days
       from egg_records
      where recorded_on between $1 and $2`,
    [from, to],
  );
  return rows[0];
}

// Deaths per batch per day up to `to` (inclusive), oldest first.
export async function deathsByBatchDay(to, exec = db) {
  const { rows } = await exec.query(
    `select batch_id as "batchId", recorded_on::text as "recordedOn", sum(deaths)::int as deaths
       from mortality_records
      where recorded_on <= $1
      group by batch_id, recorded_on
      order by recorded_on`,
    [to],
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
