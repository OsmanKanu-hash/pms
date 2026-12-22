// Rules for vaccinations. Each batch works through the schedule for its bird type.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { currentAgeDays } from "../../utils/dates.js";
import { findById as findBatch } from "../batches/batches.repository.js";
import { summaries } from "../audit/audit.describe.js";
import * as audit from "../audit/audit.service.js";
import * as repository from "./vaccines.repository.js";

const DUE_SOON_DAYS = 7;

function statusFor(item, ageDays) {
  if (item.completed) return "done";
  if (ageDays > item.dueAgeDays) return "overdue";
  if (item.dueAgeDays - ageDays <= DUE_SOON_DAYS) return "due";
  return "upcoming";
}

export async function listForBatch(batchId) {
  const batch = await findBatch(batchId);
  if (!batch) throw AppError.notFound("Batch not found.");
  const ageDays = currentAgeDays(batch);
  const schedule = await repository.scheduleForBatch(batchId, batch.birdType);
  return schedule.map((item) => ({ ...item, status: statusFor(item, ageDays) }));
}

export async function setCompleted(batchId, vaccineId, completed, user) {
  const batch = await findBatch(batchId);
  if (!batch) throw AppError.notFound("Batch not found.");
  if (batch.status !== "active") throw AppError.badRequest("This batch is archived, so its vaccinations cannot be changed.");
  const vaccine = await repository.findVaccine(vaccineId);
  if (!vaccine || vaccine.birdType !== batch.birdType) {
    throw AppError.badRequest("This vaccine is not on the schedule for this batch.");
  }
  await withTransaction(async (client) => {
    const changed = completed
      ? await repository.markCompleted(batchId, vaccineId, user.id, client)
      : await repository.markNotCompleted(batchId, vaccineId, client);
    // Ticking a vaccine that was already ticked changes nothing, so it is not logged.
    if (!changed) return;
    await audit.record(user, {
      action: "update", area: "vaccines", recordId: `${batchId}:${vaccineId}`,
      summary: summaries.vaccination(vaccine, batch, completed),
      changes: [{ field: "Status", from: completed ? "Not given" : "Given", to: completed ? "Given" : "Not given" }],
    }, client);
  });
  return listForBatch(batchId);
}

export function summary() {
  return repository.completionCounts();
}
