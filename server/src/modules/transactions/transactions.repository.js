// SQL for income and expenditure.
import { db } from "../../config/db.js";

const COLUMNS = `id, kind, recorded_on as "recordedOn", category, amount`;

export async function list(kind, exec = db) {
  const { rows } = await exec.query(
    `select ${COLUMNS} from transactions where kind = $1 order by recorded_on desc, created_at desc`,
    [kind],
  );
  return rows;
}

export async function findById(id, exec = db) {
  const { rows } = await exec.query(`select ${COLUMNS} from transactions where id = $1`, [id]);
  return rows[0] ?? null;
}

export async function insert({ kind, recordedOn, category, amount }, userId, exec = db) {
  const { rows } = await exec.query(
    `insert into transactions (kind, recorded_on, category, amount, created_by)
     values ($1, $2, $3, $4, $5) returning ${COLUMNS}`,
    [kind, recordedOn, category, amount, userId],
  );
  return rows[0];
}

export async function update(id, { recordedOn, category, amount }, exec = db) {
  const { rows } = await exec.query(
    `update transactions set recorded_on = $2, category = $3, amount = $4 where id = $1 returning ${COLUMNS}`,
    [id, recordedOn, category, amount],
  );
  return rows[0] ?? null;
}

export async function remove(id, exec = db) {
  await exec.query("delete from transactions where id = $1", [id]);
}

// Totals per category, largest first. "Egg sales" and "egg sales" count as one category.
export async function totalsByCategory(exec = db) {
  const { rows } = await exec.query(
    `select kind, min(trim(category)) as label, sum(amount) as value
       from transactions
      group by kind, lower(trim(category))
      order by sum(amount) desc`,
  );
  return rows;
}
