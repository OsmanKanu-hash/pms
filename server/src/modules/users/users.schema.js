import { z } from "zod";
import { passwordProblem } from "../../../../shared/validation.js";
import { roleField, textField } from "../../utils/fields.js";

const passwordField = z
  .string("Enter a password.")
  .max(200, "The password is too long.")
  .superRefine((value, ctx) => {
    const message = passwordProblem(value);
    if (message) ctx.addIssue({ code: "custom", message });
  });

export const createUserSchema = z.object({
  name: textField("the team member's name"),
  email: z.email("Enter a valid email address.").max(200, "Email is too long."),
  password: passwordField,
  role: roleField,
});

// Leave password out (or empty) to keep the current one.
export const updateUserSchema = z.object({
  name: textField("the team member's name"),
  role: roleField,
  password: z.union([z.literal(""), passwordField]).optional(),
});
