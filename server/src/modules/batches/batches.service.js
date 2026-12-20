// Rules for bird batches.
import { withTransaction } from "../../config/db.js";
import { AppError } from "../../utils/AppError.js";
import { currentAgeDays } from "../../utils/dates.js";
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
  const id = await repository.insert(data, user.id);
  return describe(await repository.findById(id));
}

export async function update(id, data) {
  return withTransaction(async (client) => {
    const batch = await repository.findByIdForUpdate(id, client);
    if (!batch) throw AppError.notFound("Batch not found.");
    if (batch.status !== "active") throw AppError.badRequest("This batch is archived, so it cannot be changed.");

    const current = await repository.findById(id, client);
    const records = await repository.countRecords(id, client);
    if (data.initialCount < current.deaths) {
      throw AppError.badRequest(`This batch already has ${current.deaths} deaths recorded, so it cannot have fewer birds than that.`);
    }
    if (records.eggs > 0 && data.birdType !== "Layers") {
      throw AppError.badRequest("This batch has egg records, so it must stay as Layers.");
    }
    if (records.earliestRecord && data.arrivalDate > records.earliestRecord) {
      throw AppError.badRequest(`This batch has records dated ${records.earliestRecord}, so it cannot arrive after that.`);
    }

    await repository.update(id, data, client);
    if (data.birdType !== batch.birdType) await moveVaccinationsToBirdType(id, data.birdType, client);
    return describe(await repository.findById(id, client));
  });
}

// A batch with history (egg, mortality or vaccination records) is archived so
// its records survive; an empty one is deleted.
export async function remove(id) {
  const batch = await repository.findById(id);
  if (!batch) throw AppError.notFound("Batch not found.");
  const records = await repository.countRecords(id);
  if (records.mortality + records.eggs + records.vaccinations > 0) {
    await repository.archive(id);
    return { archived: true };
  }
  await repository.remove(id);
  return { archived: false };
}
