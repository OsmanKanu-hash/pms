// Checks shared by the entry forms' validate functions. The rules themselves are
// in shared/validation.js, so the server applies the same ones.
import { TOO_OLD_MESSAGE, isTooOld } from "@shared/validation.js";
import { today } from "./format.js";

// What is wrong with a record's date, or "" when it is fine.
export function dateProblem(value) {
  if (!value || value > today()) return "Choose today or an earlier date.";
  return isTooOld(value) ? TOO_OLD_MESSAGE : "";
}
