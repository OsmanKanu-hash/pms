import { z } from "zod";
import { hasTwoDecimalsAtMost } from "../../../../shared/validation.js";
import { pastDateField, textField } from "../../utils/fields.js";

const fields = {
  recordedOn: pastDateField,
  category: textField("the type", 120),
  amount: z
    .number("Enter the amount as a number.")
    .positive("The amount must be more than zero.")
    .max(999_999_999_999, "The amount cannot be more than Le 999,999,999,999. Check for extra digits.")
    .refine(hasTwoDecimalsAtMost, "Use at most two decimal places for the amount."),
};

export const createTransactionSchema = z.object({
  kind: z.enum(["income", "expenditure"], "Choose income or expenditure."),
  ...fields,
});

// The kind of an existing record cannot be changed.
export const updateTransactionSchema = z.object(fields);
