// The audit log. Other modules call record() inside the same transaction as
// the change they make, so a change and its entry are saved together or not
// at all. Entries can be read by administrators and never changed.
import { AppError } from "../../utils/AppError.js";
import * as repository from "./audit.repository.js";
import { listQuerySchema, overviewQuerySchema } from "./audit.schema.js";

const OVERVIEW_DAYS = 7;

// actor is the signed-in user ({ id, name, role }). For a failed sign-in it is
// the account whose email was typed, or { id: null, name: <the email typed> }
// when no account has it. Pass the transaction client as exec so the entry is
// saved with the change; leave it out where there is no transaction.
// An edit that changed nothing is not logged.
export async function record(actor, { action, area, recordId = null, summary, changes = null }, exec = undefined) {
  if (action === "update" && changes && changes.length === 0) return;
  await repository.insert(
    {
      actorId: actor.id ?? null,
      actorName: String(actor.name ?? "Unknown").slice(0, 200),
      actorRole: actor.role ?? null,
      action,
      area,
      recordId: recordId === null ? null : String(recordId),
      summary,
      changes,
    },
    exec,
  );
}

function parse(schema, query) {
  const result = schema.safeParse(query);
  if (!result.success) throw AppError.badRequest(result.error.issues[0].message);
  return result.data;
}

export async function list(query) {
  const { page, pageSize, from, to } = parse(listQuerySchema, query);
  const result = await repository.list({
    from,
    to,
    limit: pageSize,
    offset: (page - 1) * pageSize,
  });
  return { ...result, page, pageSize };
}

// Every day of the window is listed, with 0 for days with no entries.
export async function overview(query) {
  const { tzOffset } = parse(overviewQuerySchema, query);
  const result = await repository.overview({ offsetMinutes: tzOffset, days: OVERVIEW_DAYS });
  const counts = new Map(result.byDay.map((day) => [day.date, day.count]));
  const localNow = new Date(Date.now() - tzOffset * 60_000);
  const byDay = Array.from({ length: OVERVIEW_DAYS }, (_, index) => {
    const day = new Date(localNow);
    day.setUTCDate(day.getUTCDate() - (OVERVIEW_DAYS - 1 - index));
    const date = day.toISOString().slice(0, 10);
    return { date, count: counts.get(date) ?? 0 };
  });
  return { ...result, byDay, days: OVERVIEW_DAYS };
}
