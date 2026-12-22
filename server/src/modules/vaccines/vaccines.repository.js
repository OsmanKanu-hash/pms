// SQL for the vaccine schedule and each batch's progress through it.
import { db } from "../../config/db.js";

// The schedule for a batch's bird type, with completion details where given.
export async function scheduleForBatch(batchId, birdType, exec = db) {
  const { rows } = await exec.query(
    `select v.id as "vaccineId", v.due_age_days as "dueAgeDays", v.age_label as "ageLabel", v.name, v.note,
            (bv.vaccine_id is not null) as completed, bv.completed_on as "completedOn"
       from vaccine_schedule v
       left join batch_vaccinations bv on bv.vaccine_id = v.id and bv.batch_id = $1
      where v.bird_type = $2
      order by v.due_age_days, v.name`,
    [batchId, birdType],
  );
  return rows;
}

export async function findVaccine(vaccineId, exec = db) {
  const { rows } = await exec.query(`select id, bird_type as "birdType", name, age_label as "ageLabel" from vaccine_schedule where id = $1`, [vaccineId]);
  return rows[0] ?? null;
}

// Both return true when something changed (false if it was already so).
export async function markCompleted(batchId, vaccineId, userId, exec = db) {
  const { rowCount } = await exec.query(
    `insert into batch_vaccinations (batch_id, vaccine_id, completed_by) values ($1, $2, $3)
     on conflict (batch_id, vaccine_id) do nothing`,
    [batchId, vaccineId, userId],
  );
  return rowCount > 0;
}

export async function markNotCompleted(batchId, vaccineId, exec = db) {
  const { rowCount } = await exec.query("delete from batch_vaccinations where batch_id = $1 and vaccine_id = $2", [batchId, vaccineId]);
  return rowCount > 0;
}

// When a batch changes bird type, moves its completed vaccines to the same
// vaccine (same name and due day) on the new type's schedule, then removes any
// left on the old schedule, which the batch no longer follows.
export async function moveToBirdType(batchId, birdType, exec = db) {
  await exec.query(
    `insert into batch_vaccinations (batch_id, vaccine_id, completed_on, completed_by)
     select bv.batch_id, target.id, bv.completed_on, bv.completed_by
       from batch_vaccinations bv
       join vaccine_schedule given on given.id = bv.vaccine_id
       join vaccine_schedule target
         on target.bird_type = $2 and target.name = given.name and target.due_age_days = given.due_age_days
      where bv.batch_id = $1 and given.bird_type <> $2
     on conflict (batch_id, vaccine_id) do nothing`,
    [batchId, birdType],
  );
  await exec.query(
    `delete from batch_vaccinations bv
      using vaccine_schedule v
      where v.id = bv.vaccine_id and bv.batch_id = $1 and v.bird_type <> $2`,
    [batchId, birdType],
  );
}

// Across all active batches: how many vaccine tasks exist and how many are done.
// Only vaccines on the batch's own schedule count, so the figures always match
// what the Vaccines page shows.
export async function completionCounts(exec = db) {
  const { rows } = await exec.query(
    `select
       (select count(*) from batches b join vaccine_schedule v on v.bird_type = b.bird_type
         where b.status = 'active')::int as total,
       (select count(*) from batch_vaccinations bv
          join batches b on b.id = bv.batch_id
          join vaccine_schedule v on v.id = bv.vaccine_id and v.bird_type = b.bird_type
         where b.status = 'active')::int as completed`,
  );
  return rows[0];
}
