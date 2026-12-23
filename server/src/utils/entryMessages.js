// What a person is told when an entry breaks one of the farm's rules: what is
// wrong, with the figures, and what to do about it. Shown beside the field (see
// AppError.forField), so each reads on its own. Pure functions, no database.
import { shortDate } from "../modules/audit/audit.describe.js";

const number = (value) => Number(value).toLocaleString("en-US");
const count = (value, one, many) => `${number(value)} ${Number(value) === 1 ? one : many}`;
const birds = (value) => count(value, "bird", "birds");
const eggs = (value) => count(value, "egg", "eggs");
const wereAlive = (value, one, many) => (value === 0 ? `No ${many} were` : `Only ${count(value, one, many)} ${value === 1 ? "was" : "were"}`);

export const messages = {
  // Choosing a batch
  batchGone: () => "This batch no longer exists. Choose another batch.",
  batchArchived: () => "This batch is archived, so its records cannot be added to or changed. Choose an active batch.",
  notLayers: (birdType) => `This is a ${birdType} batch. Eggs can only be recorded for a Layers batch.`,
  beforeArrival: (arrivalDate) => `This batch arrived on ${shortDate(arrivalDate)}. Choose that date or a later one.`,

  // Birds
  fewerThanDeaths: (deaths) => `This batch already has ${count(deaths, "death", "deaths")} recorded. Enter ${number(deaths)} or more birds.`,
  mustStayLayers: () => "This batch has egg records, so its type must stay as Layers.",
  arrivesAfterRecords: (date) => `This batch already has a record dated ${shortDate(date)}. Choose that date or an earlier one.`,
  // conflict is the worst egg record from findAboveAlive: { recordedOn, eggs, alive }.
  tooFewForEggs: (conflict, entered) =>
    `This batch has ${eggs(conflict.eggs)} recorded on ${shortDate(conflict.recordedOn)}, more than the birds that would be alive that day. Enter ${number(entered + conflict.eggs - conflict.alive)} or more birds, or correct that egg record first.`,

  // Eggs
  noneAlive: (date) => `No birds were alive in this batch on ${shortDate(date)}. Check the batch and the date.`,
  moreEggsThanLayers: (entered, alive, date) =>
    `${wereAlive(alive, "layer", "layers")} alive on ${shortDate(date)}, too few for ${eggs(entered)}. Enter ${number(alive)} or fewer, or check the date.`,
  eggsAlreadyRecorded: (date) => `Eggs are already recorded for this batch on ${shortDate(date)}. Edit that record, or choose another date.`,

  // Mortality
  moreDeathsThanBirds: (available) => (available <= 0
    ? "Every bird in this batch is already recorded as dead. Check that you chose the right batch."
    : `Only ${birds(available)} ${available === 1 ? "is" : "are"} left in this batch. Enter ${number(available)}${available === 1 ? "" : " or fewer"}.`),
  deathsBelowEggs: (conflict, entered) => {
    const allowed = entered - (conflict.eggs - conflict.alive);
    const fix = allowed >= 1 ? `Enter ${number(allowed)}${allowed === 1 ? "" : " or fewer"}, check the date,` : "Check the date,";
    return `This batch has ${eggs(conflict.eggs)} recorded on ${shortDate(conflict.recordedOn)}, more than the birds that would be alive that day. ${fix} or correct that egg record first.`;
  },

  // Formula
  repeatedIngredient: (name) => `"${name}" is listed more than once. Keep one row for it and put its full share there.`,
  sharesNotWhole: (total) => {
    const gap = Number(Math.abs(100 - total).toFixed(2));
    return `The shares add up to ${Number(total.toFixed(2))}%. ${total < 100 ? "Add" : "Take away"} ${gap}% to make exactly 100%.`;
  },

  // Team
  emailTaken: () => "Someone on the team already signs in with this email. Use a different email.",
  lastAdministratorRole: () => "This is the only administrator. Make someone else an administrator first, then change this role.",
  lastAdministratorRemove: () => "This is the only administrator. Make someone else an administrator first, then remove this person.",
};
