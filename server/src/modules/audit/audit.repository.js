// SQL for the audit log. It can add entries and read them, nothing else: the
// table refuses updates and deletes (see db/migrations/002_audit_log.sql).
import { db } from "../../config/db.js";

const COLUMNS = `
  id::text as id,
  occurred_at as "occurredAt",
  actor_id as "actorId",
  actor_name as "actorName",
  actor_role as "actorRole",
  action,
  area,
  record_id as "recordId",
  summary,
  changes`;

export async function insert({ actorId, actorName, actorRole, action, area, recordId, summary, changes }, exec = db) {
  await exec.query(
    `insert into audit_log (actor_id, actor_name, actor_role, action, area, record_id, summary, changes)
     values ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [actorId, actorName, actorRole, action, area, recordId, summary, changes?.length ? JSON.stringify(changes) : null],
  );
}

// The date filter shared by the list and its count. An empty date matches everything.
const WHERE = `
  where ($1::timestamptz is null or occurred_at >= $1)
    and ($2::timestamptz is null or occurred_at < $2)`;

// One page of entries, newest first, and how many match in all.
export async function list({ from, to, limit, offset }, exec = db) {
  const params = [from ?? null, to ?? null];
  const [page, count] = await Promise.all([
    exec.query(`select ${COLUMNS} from audit_log ${WHERE} order by occurred_at desc, id desc limit $3 offset $4`, [...params, limit, offset]),
    exec.query(`select count(*)::int as total from audit_log ${WHERE}`, params),
  ]);
  return { entries: page.rows, total: count.rows[0].total };
}

// Figures for the top of the page. Days are counted in the viewer's time zone:
// offsetMinutes is the browser's getTimezoneOffset() (minutes behind UTC).
export async function overview({ offsetMinutes, days }, exec = db) {
  const localDay = "((occurred_at at time zone 'UTC') - make_interval(mins => $1))::date";
  const localToday = "((now() at time zone 'UTC') - make_interval(mins => $1))::date";
  const [totals, byDay, topActors, actors] = await Promise.all([
    exec.query(
      `select count(*)::int as total,
              count(*) filter (where ${localDay} = ${localToday})::int as today,
              count(*) filter (where ${localDay} > ${localToday} - $2::int and area <> 'auth')::int as "recentChanges",
              count(*) filter (where ${localDay} > ${localToday} - $2::int and action = 'sign_in_failed')::int as "recentFailedSignIns",
              count(distinct actor_id) filter (where ${localDay} > ${localToday} - $2::int and action <> 'sign_in_failed')::int as "recentPeople",
              max(occurred_at) filter (where action = 'sign_in_failed') as "lastFailedSignIn"
         from audit_log`,
      [offsetMinutes, days],
    ),
    exec.query(
      `select to_char(${localDay}, 'YYYY-MM-DD') as date, count(*)::int as count
         from audit_log
        where ${localDay} > ${localToday} - $2::int
        group by 1`,
      [offsetMinutes, days],
    ),
    exec.query(
      `select actor_id as "actorId", (array_agg(actor_name order by occurred_at desc))[1] as "actorName",
              (array_agg(actor_role order by occurred_at desc))[1] as "actorRole", count(*)::int as count
         from audit_log
        where actor_id is not null and action <> 'sign_in_failed' and occurred_at > now() - interval '30 days'
        group by actor_id
        order by count(*) desc
        limit 5`,
    ),
    exec.query(
      `select distinct on (actor_id) actor_id as "actorId", actor_name as "actorName"
         from audit_log
        where actor_id is not null
        order by actor_id, occurred_at desc`,
    ),
  ]);
  return { ...totals.rows[0], byDay: byDay.rows, topActors: topActors.rows, actors: actors.rows };
}
