// Turns records into the words an audit entry shows: a one-line summary and
// the list of fields that changed. Values are saved as display text ("Le
// 576,000", "Dec 20, 2026") so an old entry reads the same even if the code
// that made it changes later. Pure functions, no database.
import { getRole } from "../../../../shared/permissions.js";

const number = (value) => Number(value).toLocaleString("en-US");
const plural = (count, one, many) => `${number(count)} ${Number(count) === 1 ? one : many}`;

// "2026-12-20" -> "Dec 20, 2026"
export function shortDate(dateKey) {
  if (!dateKey) return "";
  const [year, month, day] = String(dateKey).slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export const money = (value) => `Le ${number(value)}`;
export const roleLabel = (roleId) => getRole(roleId)?.label ?? roleId;

// Matches the client's batch label: "Layers · arrived Dec 1, 2026".
export const batchName = (birdType, arrivalDate) => `${birdType ?? "Layers"} · arrived ${shortDate(arrivalDate)}`;

// The fields shown for each kind of record, in order, as [label, display value].
export const fields = {
  batch: (batch) => [
    ["Bird type", batch.birdType],
    ["Birds", number(batch.initialCount)],
    ["Arrival date", shortDate(batch.arrivalDate)],
    ["Age at arrival", plural(batch.ageAtArrivalWeeks, "week", "weeks")],
  ],
  eggs: (record) => [
    ["Batch", batchName("Layers", record.batchArrivalDate)],
    ["Date", shortDate(record.recordedOn)],
    ["Eggs", number(record.eggs)],
    ["Layers alive that day", number(record.layersAliveOnDate)],
  ],
  mortality: (record) => [
    ["Batch", batchName(record.birdType, record.batchArrivalDate)],
    ["Date", shortDate(record.recordedOn)],
    ["Deaths", number(record.deaths)],
    ["Cause", record.cause],
  ],
  transaction: (record) => [
    ["Date", shortDate(record.recordedOn)],
    ["Category", record.category],
    ["Amount", money(record.amount)],
  ],
  formula: (formula) => [
    ["Stage", formula.stage],
    ["Age range", formula.ageRange],
    ["Ingredients", (formula.ingredients ?? []).map((item) => `${item.name} ${Number(item.percent)}%`).join(", ")],
  ],
  user: (user) => [
    ["Name", user.name],
    ["Email", user.email],
    ["Role", roleLabel(user.role)],
  ],
};

// The changes between two field lists. Pass null for `before` when a record
// is added (every field gets only "to") and null for `after` when it is
// deleted (only "from"). For an edit, only the fields that differ are kept.
export function changesBetween(before, after) {
  const order = (after ?? before ?? []).map(([field]) => field);
  const was = new Map(before ?? []);
  const now = new Map(after ?? []);
  return order
    .filter((field) => !before || !after || String(was.get(field) ?? "") !== String(now.get(field) ?? ""))
    .map((field) => ({
      field,
      ...(before ? { from: was.get(field) ?? "" } : {}),
      ...(after ? { to: now.get(field) ?? "" } : {}),
    }));
}

// One-line summaries, by area and action.
export const summaries = {
  batch: {
    create: (batch) => `Registered a ${batch.birdType} batch of ${plural(batch.initialCount, "bird", "birds")}`,
    update: (batch) => `Changed the batch ${batchName(batch.birdType, batch.arrivalDate)}`,
    archive: (batch) => `Archived the batch ${batchName(batch.birdType, batch.arrivalDate)} (it has records, so they were kept)`,
    delete: (batch) => `Deleted the batch ${batchName(batch.birdType, batch.arrivalDate)}`,
  },
  eggs: {
    create: (record) => `Recorded ${plural(record.eggs, "egg", "eggs")} for ${batchName("Layers", record.batchArrivalDate)} on ${shortDate(record.recordedOn)}`,
    update: (record) => `Changed the egg record for ${batchName("Layers", record.batchArrivalDate)} on ${shortDate(record.recordedOn)}`,
    delete: (record) => `Deleted the record of ${plural(record.eggs, "egg", "eggs")} for ${batchName("Layers", record.batchArrivalDate)} on ${shortDate(record.recordedOn)}`,
  },
  mortality: {
    create: (record) => `Recorded ${plural(record.deaths, "death", "deaths")} (${record.cause}) in ${batchName(record.birdType, record.batchArrivalDate)} on ${shortDate(record.recordedOn)}`,
    update: (record) => `Changed the mortality record for ${batchName(record.birdType, record.batchArrivalDate)} on ${shortDate(record.recordedOn)}`,
    delete: (record) => `Deleted the record of ${plural(record.deaths, "death", "deaths")} in ${batchName(record.birdType, record.batchArrivalDate)} on ${shortDate(record.recordedOn)}`,
  },
  transaction: {
    create: (record) => `Recorded ${record.kind === "income" ? "income" : "an expense"} of ${money(record.amount)} (${record.category}) on ${shortDate(record.recordedOn)}`,
    update: (record) => `Changed the ${record.kind === "income" ? "income" : "expense"} entry "${record.category}" of ${shortDate(record.recordedOn)}`,
    delete: (record) => `Deleted the ${record.kind === "income" ? "income" : "expense"} entry of ${money(record.amount)} (${record.category}) on ${shortDate(record.recordedOn)}`,
  },
  formula: {
    create: (formula) => `Added the ${formula.stage} feed formula`,
    update: (formula) => `Changed the ${formula.stage} feed formula`,
    delete: (formula) => `Deleted the ${formula.stage} feed formula`,
  },
  user: {
    create: (user) => `Added ${user.name} to the team as ${roleLabel(user.role)}`,
    update: (user) => `Changed ${user.name}'s account`,
    delete: (user) => `Removed ${user.name} (${roleLabel(user.role)}) from the team`,
  },
  vaccination: (vaccine, batch, given) =>
    `Marked ${vaccine.name} (${vaccine.ageLabel}) as ${given ? "given" : "not given"} for ${batchName(batch.birdType, batch.arrivalDate)}`,
};
