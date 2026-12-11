import { z } from "zod";
import { textField } from "../../utils/fields.js";

const ingredientSchema = z.object({
  name: textField("the ingredient name", 80),
  percent: z
    .number("Enter each percentage as a number.")
    .positive("Each percentage must be more than zero.")
    .max(100, "A percentage cannot be more than 100."),
});

export const formulaSchema = z.object({
  stage: textField("the stage", 80),
  ageRange: textField("the age range", 80),
  ingredients: z.array(ingredientSchema, "Add at least one ingredient.").min(1, "Add at least one ingredient.").max(30, "Too many ingredients."),
});
