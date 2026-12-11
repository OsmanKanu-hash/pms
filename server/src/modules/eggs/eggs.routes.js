import { requireAuth } from "../../middleware/requireAuth.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./eggs.controller.js";
import { eggSchema } from "./eggs.schema.js";

export function registerEggRoutes(router) {
  const write = requirePermission("eggs", "write");

  router.get("/api/eggs", requireAuth, requirePermission("eggs", "read"), controller.list);
  router.post("/api/eggs", requireAuth, write, validate(eggSchema), controller.create);
  router.put("/api/eggs/:id", requireAuth, write, validate(eggSchema), controller.update);
  router.delete("/api/eggs/:id", requireAuth, write, controller.remove);
}
