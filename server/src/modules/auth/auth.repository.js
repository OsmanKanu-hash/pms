// SQL for sign-in and sessions.
import { db } from "../../config/db.js";

export async function findUserByEmail(email, exec = db) {
  const { rows } = await exec.query(
    `select id, name, email, role, is_active as "isActive", password_hash as "passwordHash"
       from users where lower(email) = lower($1)`,
    [email],
  );
  return rows[0] ?? null;
}

export async function createSession(tokenHash, userId, expiresAt, exec = db) {
  await exec.query("insert into sessions (token_hash, user_id, expires_at) values ($1, $2, $3)", [tokenHash, userId, expiresAt]);
}

// The user behind a session, or null if it is missing, expired or the user was deactivated.
export async function findSessionUser(tokenHash, exec = db) {
  const { rows } = await exec.query(
    `select u.id, u.name, u.email, u.role
       from sessions s join users u on u.id = s.user_id
      where s.token_hash = $1 and s.expires_at > now() and u.is_active`,
    [tokenHash],
  );
  return rows[0] ?? null;
}

export async function deleteSession(tokenHash, exec = db) {
  await exec.query("delete from sessions where token_hash = $1", [tokenHash]);
}

export async function deleteSessionsForUser(userId, exec = db) {
  await exec.query("delete from sessions where user_id = $1", [userId]);
}

export async function deleteExpiredSessions(exec = db) {
  await exec.query("delete from sessions where expires_at <= now()");
}
