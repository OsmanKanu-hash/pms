// Gathers the inputs, then hands them to the pure builders in the service.
import { hasPermission } from "../../middleware/requirePermission.js";
import * as batchesService from "../batches/batches.service.js";
import { buildFeedPlan, feedForPeriod } from "../feeding/feeding.service.js";
import * as transactionsService from "../transactions/transactions.service.js";
import * as vaccinesService from "../vaccines/vaccines.service.js";
import { todayString } from "../../utils/dates.js";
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

// Everyone who can open the analysis page may see the finance totals on it.
export async function analysis(ctx) {
  const [batches, eggDays, causes, vaccinations, finance] = await Promise.all([
    batchesService.list(),
    repository.eggDays(),
    repository.deathsByCause(),
    vaccinesService.summary(),
    transactionsService.summary(ctx.user),
  ]);
  return service.buildAnalysis({
    batches,
    eggDays: service.withProductionPercent(eggDays),
    causes,
    vaccinations,
    feedPlan: buildFeedPlan(batches),
    finance,
  });
}
