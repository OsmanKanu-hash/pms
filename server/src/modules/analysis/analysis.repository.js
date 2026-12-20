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

// Records for the Analysis page between two dates (inclusive). Only the figures:
// who entered a record is left out. Causes and categories that differ only in
// capitals or spaces count as one ("Heat stress" and "heat stress").
export async function eggRows(from, to, exec = db) {
  const { rows } = await exec.query(
    `select batch_id as "batchId", recorded_on::text as date, sum(eggs)::int as eggs, sum(layers_alive_on_date)::int as layers
       from egg_records
      where recorded_on between $1 and $2
      group by batch_id, recorded_on
      order by recorded_on`,
    [from, to],
  );
  return rows;
}

export async function deathRows(from, to, exec = db) {
  const { rows } = await exec.query(
    `select batch_id as "batchId", recorded_on::text as date, min(trim(cause)) as cause, sum(deaths)::int as deaths
       from mortality_records
      where recorded_on between $1 and $2
      group by batch_id, recorded_on, lower(trim(cause))
      order by recorded_on`,
    [from, to],
  );
  return rows;
}

export async function moneyRows(from, to, exec = db) {
  const { rows } = await exec.query(
    `select kind, recorded_on::text as date, min(trim(category)) as category, sum(amount)::float8 as amount
       from transactions
      where recorded_on between $1 and $2
      group by kind, recorded_on, lower(trim(category))
      order by recorded_on`,
    [from, to],
  );
  return rows;
}
