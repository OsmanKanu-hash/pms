import { requireAuth } from "../../middleware/requireAuth.js";
import { requireAnyRead, requirePermission } from "../../middleware/requirePermission.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./batches.controller.js";
import { batchSchema } from "./batches.schema.js";

export function registerBatchRoutes(router) {
  const write = requirePermission("birds", "write");

  // The batch list feeds the pages where records are entered against a batch.
  // Totals for everyone else come from /api/summary, /api/dashboard and /api/feed-plan.
  router.get("/api/batches", requireAuth, requireAnyRead("birds", "eggs", "mortality", "vaccines"), controller.list);
  router.post("/api/batches", requireAuth, write, validate(batchSchema), controller.create);
  router.put("/api/batches/:id", requireAuth, write, validate(batchSchema), controller.update);
  router.delete("/api/batches/:id", requireAuth, write, controller.remove);
}
