// Rules for mortality records.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { findByIdForUpdate } from "../batches/batches.repository.js";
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
  if (!batch) throw AppError.badRequest("Choose a batch.");
  if (batch.status !== "active") throw AppError.badRequest("This batch is archived.");
  if (data.recordedOn < batch.arrivalDate) {
    throw AppError.badRequest(`This batch arrived on ${batch.arrivalDate}; the date cannot be earlier.`);
  }
  const otherDeaths = await repository.sumDeaths(data.batchId, { excludeId }, client);
  const available = batch.initialCount - otherDeaths;
  if (data.deaths > available) {
    throw AppError.badRequest(`Cannot record this mortality: this batch has only ${available} birds available.`);
  }
}

export function create(data, user) {
  return withTransaction(async (client) => {
    await assertFitsBatch(data, null, client);
    const id = await repository.insert(data, user.id, client);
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
