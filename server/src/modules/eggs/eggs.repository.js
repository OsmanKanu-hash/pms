// SQL for egg records.
import { db } from "../../config/db.js";

const SELECT = `
  select e.id, e.batch_id as "batchId", e.recorded_on as "recordedOn", e.eggs,
         e.layers_alive_on_date as "layersAliveOnDate",
         round(e.eggs * 100.0 / e.layers_alive_on_date)::int as "productionPercent",
         b.arrival_date as "batchArrivalDate"
    from egg_records e join batches b on b.id = e.batch_id`;

export async function list(exec = db) {
  const { rows } = await exec.query(`${SELECT} order by e.recorded_on desc, e.created_at desc`);
  return rows;
}

export async function findById(id, exec = db) {
  const { rows } = await exec.query(`${SELECT} where e.id = $1`, [id]);
  return rows[0] ?? null;
}

export async function insert({ batchId, recordedOn, eggs, layersAliveOnDate }, userId, exec = db) {
  const { rows } = await exec.query(
    `insert into egg_records (batch_id, recorded_on, eggs, layers_alive_on_date, created_by)
     values ($1, $2, $3, $4, $5) returning id`,
    [batchId, recordedOn, eggs, layersAliveOnDate, userId],
  );
  return rows[0].id;
}

export async function update(id, { batchId, recordedOn, eggs, layersAliveOnDate }, exec = db) {
  await exec.query(
    "update egg_records set batch_id = $2, recorded_on = $3, eggs = $4, layers_alive_on_date = $5 where id = $1",
    [id, batchId, recordedOn, eggs, layersAliveOnDate],
  );
}

export async function remove(id, exec = db) {
  const { rowCount } = await exec.query("delete from egg_records where id = $1", [id]);
  return rowCount > 0;
}
