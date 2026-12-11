// SQL for mortality records.
import { db } from "../../config/db.js";

const SELECT = `
  select m.id, m.batch_id as "batchId", m.recorded_on as "recordedOn", m.deaths, m.cause,
         b.bird_type as "birdType", b.arrival_date as "batchArrivalDate"
    from mortality_records m join batches b on b.id = m.batch_id`;

export async function list(exec = db) {
  const { rows } = await exec.query(`${SELECT} order by m.recorded_on desc, m.created_at desc`);
  return rows;
}

export async function findById(id, exec = db) {
  const { rows } = await exec.query(`${SELECT} where m.id = $1`, [id]);
  return rows[0] ?? null;
}

export async function insert({ batchId, recordedOn, deaths, cause }, userId, exec = db) {
  const { rows } = await exec.query(
    `insert into mortality_records (batch_id, recorded_on, deaths, cause, created_by)
     values ($1, $2, $3, $4, $5) returning id`,
    [batchId, recordedOn, deaths, cause, userId],
  );
  return rows[0].id;
}

export async function update(id, { batchId, recordedOn, deaths, cause }, exec = db) {
  await exec.query(
    "update mortality_records set batch_id = $2, recorded_on = $3, deaths = $4, cause = $5 where id = $1",
    [id, batchId, recordedOn, deaths, cause],
  );
}

export async function remove(id, exec = db) {
  const { rowCount } = await exec.query("delete from mortality_records where id = $1", [id]);
  return rowCount > 0;
}

// Total deaths in a batch. `excludeId` leaves out the record being edited;
// `upToDate` counts only deaths on or before that date.
export async function sumDeaths(batchId, { excludeId = null, upToDate = null } = {}, exec = db) {
  const { rows } = await exec.query(
    `select coalesce(sum(deaths), 0)::int as total
       from mortality_records
      where batch_id = $1
        and ($2::uuid is null or id <> $2)
        and ($3::date is null or recorded_on <= $3)`,
    [batchId, excludeId, upToDate],
  );
  return rows[0].total;
}
