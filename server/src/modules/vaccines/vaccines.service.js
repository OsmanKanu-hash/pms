// Rules for vaccinations. Each batch works through the schedule for its bird type.
import { AppError } from "../../utils/AppError.js";
import { currentAgeDays } from "../../utils/dates.js";
import { findById as findBatch } from "../batches/batches.repository.js";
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
  if (completed) await repository.markCompleted(batchId, vaccineId, user.id);
  else await repository.markNotCompleted(batchId, vaccineId);
  return listForBatch(batchId);
}

export function summary() {
  return repository.completionCounts();
}
