import { z } from "zod";

export const toggleSchema = z.object({
  completed: z.boolean("Say whether the vaccine was given."),
});
