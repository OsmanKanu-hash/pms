// Rules for bird batches.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { messages } from "../../utils/entryMessages.js";
import { currentAgeDays } from "../../utils/dates.js";
import { changesBetween, fields, summaries } from "../audit/audit.describe.js";
import * as audit from "../audit/audit.service.js";
import { findAboveAlive } from "../eggs/eggs.repository.js";
import { moveToBirdType as moveVaccinationsToBirdType } from "../vaccines/vaccines.repository.js";
import * as repository from "./batches.repository.js";

// Adds the calculated fields: birds alive and current age.
export function describe(batch) {
  const ageDays = currentAgeDays(batch);
  return {
    ...batch,
    alive: Math.max(batch.initialCount - batch.deaths, 0),
    ageDays,
    ageWeeks: Math.floor(ageDays / 7),
  };
}

export async function list(options) {
  return (await repository.list(options)).map(describe);
}

export async function create(data, user) {
  return withTransaction(async (client) => {
    const id = await repository.insert(data, user.id, client);
    const batch = describe(await repository.findById(id, client));
    await audit.record(user, {
      action: "create", area: "birds", recordId: id,
      summary: summaries.batch.create(batch), changes: changesBetween(null, fields.batch(batch)),
    }, client);
    return batch;
  });
}

export async function update(id, data, user) {
  return withTransaction(async (client) => {
    const batch = await repository.findByIdForUpdate(id, client);
    if (!batch) throw AppError.notFound("Batch not found.");
    if (batch.status !== "active") throw AppError.badRequest("This batch is archived, so it cannot be changed.");

    const current = await repository.findById(id, client);
    const records = await repository.countRecords(id, client);
    if (data.initialCount < current.deaths) {
      throw AppError.forField("initialCount", messages.fewerThanDeaths(current.deaths));
    }
    if (records.eggs > 0 && data.birdType !== "Layers") {
      throw AppError.forField("birdType", messages.mustStayLayers());
    }
    if (records.earliestRecord && data.arrivalDate > records.earliestRecord) {
      throw AppError.forField("arrivalDate", messages.arrivesAfterRecords(records.earliestRecord));
    }

    await repository.update(id, data, client);
    const conflict = await findAboveAlive(id, client);
    if (conflict) {
      throw AppError.forField("initialCount", messages.tooFewForEggs(conflict, data.initialCount));
    }
    if (data.birdType !== batch.birdType) await moveVaccinationsToBirdType(id, data.birdType, client);
    const updated = describe(await repository.findById(id, client));
    await audit.record(user, {
      action: "update", area: "birds", recordId: id,
      summary: summaries.batch.update(updated), changes: changesBetween(fields.batch(current), fields.batch(updated)),
    }, client);
    return updated;
  });
}

// A batch with history (egg, mortality or vaccination records) is archived so
// its records survive; an empty one is deleted.
export async function remove(id, user) {
  return withTransaction(async (client) => {
    const batch = await repository.findById(id, client);
    if (!batch) throw AppError.notFound("Batch not found.");
    const records = await repository.countRecords(id, client);
    if (records.mortality + records.eggs + records.vaccinations > 0) {
      await repository.archive(id, client);
      await audit.record(user, {
        action: "archive", area: "birds", recordId: id,
        summary: summaries.batch.archive(batch), changes: [{ field: "Status", from: "Active", to: "Archived" }],
      }, client);
      return { archived: true };
    }
    await repository.remove(id, client);
    await audit.record(user, {
      action: "delete", area: "birds", recordId: id,
      summary: summaries.batch.delete(batch), changes: changesBetween(fields.batch(batch), null),
    }, client);
    return { archived: false };
  });
}
