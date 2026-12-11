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
  const { rows } = await exec.query(`select id, bird_type as "birdType" from vaccine_schedule where id = $1`, [vaccineId]);
  return rows[0] ?? null;
}

export async function markCompleted(batchId, vaccineId, userId, exec = db) {
  await exec.query(
    `insert into batch_vaccinations (batch_id, vaccine_id, completed_by) values ($1, $2, $3)
     on conflict (batch_id, vaccine_id) do nothing`,
    [batchId, vaccineId, userId],
  );
}

export async function markNotCompleted(batchId, vaccineId, exec = db) {
  await exec.query("delete from batch_vaccinations where batch_id = $1 and vaccine_id = $2", [batchId, vaccineId]);
}

// Across all active batches: how many vaccine tasks exist and how many are done.
export async function completionCounts(exec = db) {
  const { rows } = await exec.query(
    `select
       (select count(*) from batches b join vaccine_schedule v on v.bird_type = b.bird_type
         where b.status = 'active')::int as total,
       (select count(*) from batch_vaccinations bv join batches b on b.id = bv.batch_id
         where b.status = 'active')::int as completed`,
  );
  return rows[0];
}
