import { z } from "zod";
import { roleField, textField } from "../../utils/fields.js";

const passwordField = z
  .string("Enter a password.")
  .min(8, "The password must be at least 8 characters.")
  .max(200, "The password is too long.");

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
  password: z.union([passwordField, z.literal("")]).optional(),
});
