import { z } from "zod";
import { birdTypeField, pastDateField, wholeNumberField } from "../../utils/fields.js";

export const batchSchema = z.object({
  birdType: birdTypeField,
  initialCount: wholeNumberField("Number of birds", 1),
  arrivalDate: pastDateField,
  ageAtArrivalWeeks: wholeNumberField("Age in weeks", 0).max(520, "Age in weeks is too large."),
});
