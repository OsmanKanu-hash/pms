// Gathers the inputs, then hands them to the pure builders in the service.
import { hasPermission } from "../../middleware/requirePermission.js";
import * as batchesService from "../batches/batches.service.js";
import { buildFeedPlan, feedByDay, feedForPeriod } from "../feeding/feeding.service.js";
import * as transactionsService from "../transactions/transactions.service.js";
import * as vaccinesService from "../vaccines/vaccines.service.js";
import { AppError } from "../../utils/AppError.js";
import { daysBetween, isValidDate, todayString } from "../../utils/dates.js";
import * as repository from "./analysis.repository.js";
import * as service from "./analysis.service.js";

export async function summary() {
  return service.summarizeBatches(await batchesService.list());
}

export async function dashboard(ctx) {
  const canSeeMoney = hasPermission(ctx.user, "income", "read") || hasPermission(ctx.user, "expenditure", "read");
  const today = todayString();
  const monthFrom = `${today.slice(0, 8)}01`;
  const [batches, latestDays, monthEggs, deaths, vaccinations, finance] = await Promise.all([
    batchesService.list(),
    repository.eggDays({ limit: 1 }),
    repository.eggsBetween(monthFrom, today),
    repository.deathsByBatchDay(today),
    vaccinesService.summary(),
    canSeeMoney ? transactionsService.summary(ctx.user) : null,
  ]);
  return service.buildDashboard({
    latestEggDay: service.withProductionPercent(latestDays)[0],
    eggsThisMonth: { from: monthFrom, to: today, ...monthEggs },
    feedThisMonth: { from: monthFrom, to: today, ...feedForPeriod(batches, deaths, monthFrom, today) },
    feedPlan: buildFeedPlan(batches),
    vaccinations,
    finance,
  });
}

const MAX_RANGE_DAYS = 3 * 366 + 31; // a little over three years, enough for "this year" against last year

function shiftDays(key, days) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

// The records behind the Analysis page for one date range (default: the last 30
// days), so the page can be filtered by bird type, batch and words without
// asking again. Everyone who can open the Analysis page may read them: they hold
// figures only, never who entered them.
//   GET /api/analysis/records?from=YYYY-MM-DD&to=YYYY-MM-DD
//   { from, to, today, batches, eggs, deaths, money, feed, vaccines }
export async function records(ctx) {
  const today = todayString();
  const to = ctx.query.to ?? today;
  const from = ctx.query.from ?? shiftDays(to, -29);
  if (!isValidDate(from) || !isValidDate(to)) throw AppError.badRequest("Dates must be written as YYYY-MM-DD.");
  if (from > to) throw AppError.badRequest("The start date must not be after the end date.");
  if (daysBetween(from, to) > MAX_RANGE_DAYS) throw AppError.badRequest("Choose a range of three years or less.");

  const [batches, eggs, deaths, money, deathsToDate] = await Promise.all([
    batchesService.list({ includeArchived: true }),
    repository.eggRows(from, to),
    repository.deathRows(from, to),
    repository.moneyRows(from, to),
    repository.deathsByBatchDay(to),
  ]);
  // Every active batch's checklist, with each vaccine's status today.
  const active = batches.filter((batch) => batch.status === "active");
  const schedules = await Promise.all(active.map((batch) => vaccinesService.listForBatch(batch.id)));
  const vaccines = schedules.flatMap((schedule, index) => schedule.map((item) => ({
    batchId: active[index].id,
    vaccineId: item.vaccineId,
    name: item.name,
    ageLabel: item.ageLabel,
    dueAgeDays: item.dueAgeDays,
    status: item.status,
  })));

  return {
    from,
    to,
    today,
    batches: batches.map(({ id, birdType, initialCount, arrivalDate, ageAtArrivalWeeks, status, deaths: batchDeaths, alive, ageWeeks }) => ({
      id, birdType, initialCount, arrivalDate, ageAtArrivalWeeks, status, deaths: batchDeaths, alive, ageWeeks,
    })),
    eggs,
    deaths,
    money,
    feed: feedByDay(batches, deathsToDate, from, to),
    vaccines,
  };
}
