import { z } from "zod";

export const loginSchema = z.object({
  email: z.string("Enter your email.").trim().min(1, "Enter your email.").max(200, "Email is too long."),
  password: z.string("Enter your password.").min(1, "Enter your password.").max(200, "Password is too long."),
});
