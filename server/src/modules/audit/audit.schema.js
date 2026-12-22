// The query string of the audit log routes. The dates are the only filter, and optional.
import { z } from "zod";

const optional = (schema) => z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

export const listQuerySchema = z.object({
  page: z.coerce.number("Choose a page.").int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number("Choose how many entries to show.").int().min(1).max(100).default(20),
  from: optional(z.iso.datetime("Choose a valid start time.")),
  to: optional(z.iso.datetime("Choose a valid end time.")),
});

export const overviewQuerySchema = z.object({
  // The browser's Date#getTimezoneOffset(): minutes behind UTC (Freetown is 0).
  tzOffset: z.coerce.number().int().min(-840).max(840).default(0),
});
