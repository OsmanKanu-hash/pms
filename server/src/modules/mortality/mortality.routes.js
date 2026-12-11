import { requireAuth } from "../../middleware/requireAuth.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./mortality.controller.js";
import { mortalitySchema } from "./mortality.schema.js";

export function registerMortalityRoutes(router) {
  const write = requirePermission("mortality", "write");

  router.get("/api/mortality", requireAuth, requirePermission("mortality", "read"), controller.list);
  router.post("/api/mortality", requireAuth, write, validate(mortalitySchema), controller.create);
  router.put("/api/mortality/:id", requireAuth, write, validate(mortalitySchema), controller.update);
  router.delete("/api/mortality/:id", requireAuth, write, controller.remove);
}
