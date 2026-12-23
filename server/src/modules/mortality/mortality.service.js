// Rules for mortality records.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { messages } from "../../utils/entryMessages.js";
import { findByIdForUpdate } from "../batches/batches.repository.js";
import { findAboveAlive } from "../eggs/eggs.repository.js";
import { changesBetween, fields, summaries } from "../audit/audit.describe.js";
import * as audit from "../audit/audit.service.js";
import * as repository from "./mortality.repository.js";

export function list() {
  return repository.list();
}

// Checks the record against its batch. Must run inside a transaction: the batch
// row is locked so the "birds available" figure cannot change underneath us.
async function assertFitsBatch(data, excludeId, client) {
  const batch = await findByIdForUpdate(data.batchId, client);
  if (!batch) throw AppError.forField("batchId", messages.batchGone());
  if (batch.status !== "active") throw AppError.forField("batchId", messages.batchArchived());
  if (data.recordedOn < batch.arrivalDate) {
    throw AppError.forField("recordedOn", messages.beforeArrival(batch.arrivalDate));
  }
  const otherDeaths = await repository.sumDeaths(data.batchId, { excludeId }, client);
  const available = batch.initialCount - otherDeaths;
  if (data.deaths > available) {
    throw AppError.forField("deaths", messages.moreDeathsThanBirds(available));
  }
}

// Deaths dated before existing egg records lower the birds alive on those days.
// Checked once the record is saved; throwing undoes the whole change.
async function assertEggsStillFit(data, client) {
  const conflict = await findAboveAlive(data.batchId, client);
  if (conflict) {
    throw AppError.forField("deaths", messages.deathsBelowEggs(conflict, data.deaths));
  }
}

export function create(data, user) {
  return withTransaction(async (client) => {
    await assertFitsBatch(data, null, client);
    const id = await repository.insert(data, user.id, client);
    await assertEggsStillFit(data, client);
    const record = await repository.findById(id, client);
    await audit.record(user, {
      action: "create", area: "mortality", recordId: id,
      summary: summaries.mortality.create(record), changes: changesBetween(null, fields.mortality(record)),
    }, client);
    return record;
  });
}

export function update(id, data, user) {
  return withTransaction(async (client) => {
    const before = await repository.findById(id, client);
    if (!before) throw AppError.notFound("Mortality record not found.");
    await assertFitsBatch(data, id, client);
    await repository.update(id, data, client);
    await assertEggsStillFit(data, client);
    const after = await repository.findById(id, client);
    await audit.record(user, {
      action: "update", area: "mortality", recordId: id,
      summary: summaries.mortality.update(after), changes: changesBetween(fields.mortality(before), fields.mortality(after)),
    }, client);
    return after;
  });
}

export function remove(id, user) {
  return withTransaction(async (client) => {
    const record = await repository.findById(id, client);
    if (!record || !(await repository.remove(id, client))) throw AppError.notFound("Mortality record not found.");
    await audit.record(user, {
      action: "delete", area: "mortality", recordId: id,
      summary: summaries.mortality.delete(record), changes: changesBetween(fields.mortality(record), null),
    }, client);
  });
}
