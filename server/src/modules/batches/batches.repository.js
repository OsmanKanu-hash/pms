// SQL for bird batches.
import { db } from "../../config/db.js";

const COLUMNS = `
  b.id,
  b.bird_type as "birdType",
  b.initial_count as "initialCount",
  b.arrival_date as "arrivalDate",
  b.age_at_arrival_weeks as "ageAtArrivalWeeks",
  b.status,
  coalesce((select sum(m.deaths) from mortality_records m where m.batch_id = b.id), 0)::int as deaths`;

export async function list({ includeArchived = false } = {}, exec = db) {
  const { rows } = await exec.query(
    `select ${COLUMNS} from batches b
      where $1::boolean or b.status = 'active'
      order by b.arrival_date desc, b.created_at desc`,
    [includeArchived],
  );
  return rows;
}

export async function findById(id, exec = db) {
  const { rows } = await exec.query(`select ${COLUMNS} from batches b where b.id = $1`, [id]);
  return rows[0] ?? null;
}

// Locks the batch row until the transaction ends, so two people recording
// deaths at the same moment cannot both pass the "birds available" check.
export async function findByIdForUpdate(id, client) {
  const { rows } = await client.query(
    `select id, bird_type as "birdType", initial_count as "initialCount", arrival_date as "arrivalDate",
            age_at_arrival_weeks as "ageAtArrivalWeeks", status
       from batches where id = $1 for update`,
    [id],
  );
  return rows[0] ?? null;
}

export async function insert({ birdType, initialCount, arrivalDate, ageAtArrivalWeeks }, userId, exec = db) {
  const { rows } = await exec.query(
    `insert into batches (bird_type, initial_count, arrival_date, age_at_arrival_weeks, created_by)
     values ($1, $2, $3, $4, $5) returning id`,
    [birdType, initialCount, arrivalDate, ageAtArrivalWeeks, userId],
  );
  return rows[0].id;
}

export async function update(id, { birdType, initialCount, arrivalDate, ageAtArrivalWeeks }, exec = db) {
  await exec.query(
    `update batches set bird_type = $2, initial_count = $3, arrival_date = $4, age_at_arrival_weeks = $5 where id = $1`,
    [id, birdType, initialCount, arrivalDate, ageAtArrivalWeeks],
  );
}

export async function archive(id, exec = db) {
  await exec.query("update batches set status = 'archived' where id = $1", [id]);
}

export async function remove(id, exec = db) {
  await exec.query("delete from batches where id = $1", [id]);
}

export async function countRecords(id, exec = db) {
  const { rows } = await exec.query(
    `select (select count(*) from mortality_records where batch_id = $1)::int as mortality,
            (select count(*) from egg_records where batch_id = $1)::int as eggs,
            (select count(*) from batch_vaccinations where batch_id = $1)::int as vaccinations,
            (select min(recorded_on) from (
               select recorded_on from mortality_records where batch_id = $1
               union all
               select recorded_on from egg_records where batch_id = $1) records) as "earliestRecord"`,
    [id],
  );
  return rows[0];
}
