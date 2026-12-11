// validate(schema) checks ctx.body against a Zod schema and replaces it with
// the cleaned result, so controllers only ever see valid data.
import { AppError } from "../utils/AppError.js";

export function validate(schema) {
  return async function validateBody(ctx) {
    const result = schema.safeParse(ctx.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message }));
      const first = details[0];
      // Zod's built-in messages ("Invalid input...") do not name the field; ours do.
      const message = first.field && first.message.startsWith("Invalid") ? `${first.field}: ${first.message}` : first.message;
      throw AppError.badRequest(message, details);
    }
    ctx.body = result.data;
  };
}
