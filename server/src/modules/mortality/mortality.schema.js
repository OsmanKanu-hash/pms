import { z } from "zod";
import { idField, pastDateField, textField, wholeNumberField } from "../../utils/fields.js";

export const mortalitySchema = z.object({
  batchId: idField,
  recordedOn: pastDateField,
  deaths: wholeNumberField("Dead birds", 1),
  cause: textField("the cause of death", 200),
});
