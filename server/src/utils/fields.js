// Zod field definitions shared by the module schemas.
import { z } from "zod";
import { BIRD_TYPES, ROLE_IDS } from "../../../shared/permissions.js";
import { TOO_OLD_MESSAGE, isTooOld } from "../../../shared/validation.js";
import { isFutureDate, isValidDate } from "./dates.js";

export const idField = z.uuid("Choose a batch from the list.");

export const pastDateField = z
  .string("Enter a date.")
  .refine(isValidDate, "Enter a valid date.")
  .refine((value) => !isValidDate(value) || !isFutureDate(value), "The date cannot be in the future.")
  .refine((value) => !isValidDate(value) || !isTooOld(value), TOO_OLD_MESSAGE);

export const textField = (label, max = 120) =>
  z.string(`Enter ${label}.`).trim().min(1, `Enter ${label}.`).max(max, `This is too long. Use ${max} characters or fewer.`);

export const wholeNumberField = (label, min, max = 10_000_000) =>
  z
    .number(`Enter ${label} as a number.`)
    .int(`${label} must be a whole number.`)
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} cannot be more than ${max.toLocaleString("en-US")}. Check for extra digits.`);

export const birdTypeField = z.enum(BIRD_TYPES, "Choose a bird type.");
export const roleField = z.enum(ROLE_IDS, "Choose a role.");
