import { requireAuth } from "../../middleware/requireAuth.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./vaccines.controller.js";
import { toggleSchema } from "./vaccines.schema.js";

export function registerVaccineRoutes(router) {
  router.get("/api/batches/:id/vaccinations", requireAuth, requirePermission("vaccines", "read"), controller.listForBatch);
  router.put(
    "/api/batches/:id/vaccinations/:vaccineId",
    requireAuth,
    requirePermission("vaccines", "write"),
    validate(toggleSchema),
    controller.setCompleted,
  );
}
