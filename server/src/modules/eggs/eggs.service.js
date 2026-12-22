// Rules for egg records.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { findByIdForUpdate } from "../batches/batches.repository.js";
import { sumDeaths } from "../mortality/mortality.repository.js";
import { changesBetween, fields, summaries } from "../audit/audit.describe.js";
import * as audit from "../audit/audit.service.js";
import * as repository from "./eggs.repository.js";

export function list() {
  return repository.list();
}

// Works out how many layers were alive in the batch on the record's date and
// checks the egg count against it. That number is saved with the record, so
// the production percentage of an old entry never changes afterwards.
async function withLayersAlive(data, client) {
  const batch = await findByIdForUpdate(data.batchId, client);
  if (!batch) throw AppError.badRequest("Choose a layer batch.");
  if (batch.birdType !== "Layers") throw AppError.badRequest("Eggs can only be recorded for a Layers batch.");
  if (batch.status !== "active") throw AppError.badRequest("This batch is archived.");
  if (data.recordedOn < batch.arrivalDate) {
    throw AppError.badRequest(`This batch arrived on ${batch.arrivalDate}; the date cannot be earlier.`);
  }
  const deaths = await sumDeaths(data.batchId, { upToDate: data.recordedOn }, client);
  const layersAliveOnDate = batch.initialCount - deaths;
  if (layersAliveOnDate <= 0) throw AppError.badRequest("This batch had no layers alive on that date.");
  if (data.eggs > layersAliveOnDate) {
    throw AppError.badRequest(`Eggs produced (${data.eggs}) is more than the ${layersAliveOnDate} layers alive in this batch on that date.`);
  }
  return { ...data, layersAliveOnDate };
}

function explainDuplicate(error) {
  if (error.code === "23505") {
    return AppError.conflict("This batch already has an egg record for that date. Edit the existing record instead.");
  }
  return error;
}

export async function create(data, user) {
  try {
    return await withTransaction(async (client) => {
      const id = await repository.insert(await withLayersAlive(data, client), user.id, client);
      const record = await repository.findById(id, client);
      await audit.record(user, {
        action: "create", area: "eggs", recordId: id,
        summary: summaries.eggs.create(record), changes: changesBetween(null, fields.eggs(record)),
      }, client);
      return record;
    });
  } catch (error) {
    throw explainDuplicate(error);
  }
}

export async function update(id, data, user) {
  try {
    return await withTransaction(async (client) => {
      const before = await repository.findById(id, client);
      if (!before) throw AppError.notFound("Egg record not found.");
      await repository.update(id, await withLayersAlive(data, client), client);
      const after = await repository.findById(id, client);
      await audit.record(user, {
        action: "update", area: "eggs", recordId: id,
        summary: summaries.eggs.update(after), changes: changesBetween(fields.eggs(before), fields.eggs(after)),
      }, client);
      return after;
    });
  } catch (error) {
    throw explainDuplicate(error);
  }
}

export function remove(id, user) {
  return withTransaction(async (client) => {
    const record = await repository.findById(id, client);
    if (!record || !(await repository.remove(id, client))) throw AppError.notFound("Egg record not found.");
    await audit.record(user, {
      action: "delete", area: "eggs", recordId: id,
      summary: summaries.eggs.delete(record), changes: changesBetween(fields.eggs(record), null),
    }, client);
  });
}
