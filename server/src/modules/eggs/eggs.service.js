// Rules for egg records.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { messages } from "../../utils/entryMessages.js";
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
  if (!batch) throw AppError.forField("batchId", messages.batchGone());
  if (batch.birdType !== "Layers") throw AppError.forField("batchId", messages.notLayers(batch.birdType));
  if (batch.status !== "active") throw AppError.forField("batchId", messages.batchArchived());
  if (data.recordedOn < batch.arrivalDate) {
    throw AppError.forField("recordedOn", messages.beforeArrival(batch.arrivalDate));
  }
  const deaths = await sumDeaths(data.batchId, { upToDate: data.recordedOn }, client);
  const layersAliveOnDate = batch.initialCount - deaths;
  if (layersAliveOnDate <= 0) throw AppError.forField("recordedOn", messages.noneAlive(data.recordedOn));
  if (data.eggs > layersAliveOnDate) {
    throw AppError.forField("eggs", messages.moreEggsThanLayers(data.eggs, layersAliveOnDate, data.recordedOn));
  }
  return { ...data, layersAliveOnDate };
}

function explainDuplicate(error, data) {
  if (error.code === "23505") {
    return AppError.forField("recordedOn", messages.eggsAlreadyRecorded(data.recordedOn), 409);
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
    throw explainDuplicate(error, data);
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
    throw explainDuplicate(error, data);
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
