import { z } from "zod";
import { pastDateField, textField } from "../../utils/fields.js";

const fields = {
  recordedOn: pastDateField,
  category: textField("the type", 120),
  amount: z
    .number("Enter the amount as a number.")
    .positive("The amount must be more than zero.")
    .max(999_999_999_999, "The amount is too large.")
    .transform((value) => Math.round(value * 100) / 100),
};

export const createTransactionSchema = z.object({
  kind: z.enum(["income", "expenditure"], "Choose income or expenditure."),
  ...fields,
});

// The kind of an existing record cannot be changed.
export const updateTransactionSchema = z.object(fields);
