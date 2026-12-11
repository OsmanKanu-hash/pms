import { z } from "zod";
import { idField, pastDateField, wholeNumberField } from "../../utils/fields.js";

export const eggSchema = z.object({
  batchId: idField,
  recordedOn: pastDateField,
  eggs: wholeNumberField("Eggs produced", 0),
});
