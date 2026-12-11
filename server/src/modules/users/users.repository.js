// SQL for team members. password_hash is never selected here.
import { db } from "../../config/db.js";

const COLUMNS = `id, name, email, role, is_active as "isActive"`;

export async function list(exec = db) {
  const { rows } = await exec.query(`select ${COLUMNS} from users order by created_at`);
  return rows;
}

export async function findById(id, exec = db) {
  const { rows } = await exec.query(`select ${COLUMNS} from users where id = $1`, [id]);
  return rows[0] ?? null;
}

export async function insert({ name, email, passwordHash, role }, exec = db) {
  const { rows } = await exec.query(
    `insert into users (name, email, password_hash, role) values ($1, $2, $3, $4) returning ${COLUMNS}`,
    [name, email, passwordHash, role],
  );
  return rows[0];
}

export async function update(id, { name, role }, exec = db) {
  const { rows } = await exec.query(`update users set name = $2, role = $3 where id = $1 returning ${COLUMNS}`, [id, name, role]);
  return rows[0] ?? null;
}

export async function updatePassword(id, passwordHash, exec = db) {
  await exec.query("update users set password_hash = $2 where id = $1", [id, passwordHash]);
}

export async function remove(id, exec = db) {
  await exec.query("delete from users where id = $1", [id]);
}

export async function countActiveAdministrators(exec = db) {
  const { rows } = await exec.query("select count(*)::int as count from users where role = 'administrator' and is_active");
  return rows[0].count;
}
