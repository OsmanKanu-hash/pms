import { z } from "zod";
import { textField } from "../../utils/fields.js";

const ingredientSchema = z.object({
  name: textField("the ingredient name", 80),
  percent: z
    .number("Enter each percentage as a number.")
    .positive("Each percentage must be more than zero.")
    .max(100, "A percentage cannot be more than 100.")
    // Percentages are stored to two decimal places; more would be rounded and
    // the saved shares would no longer add up to exactly 100%.
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, "Use at most two decimal places for each percentage."),
});

export const formulaSchema = z.object({
  stage: textField("the stage", 80),
  ageRange: textField("the age range", 80),
  ingredients: z.array(ingredientSchema, "Add at least one ingredient.").min(1, "Add at least one ingredient.").max(30, "Too many ingredients."),
});
