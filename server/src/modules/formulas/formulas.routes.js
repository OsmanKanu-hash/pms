import { requireAuth } from "../../middleware/requireAuth.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./formulas.controller.js";
import { formulaSchema } from "./formulas.schema.js";

export function registerFormulaRoutes(router) {
  const read = requirePermission("formula", "read");
  const write = requirePermission("formula", "write");

  router.get("/api/formulas", requireAuth, read, controller.list);
  router.post("/api/formulas", requireAuth, write, validate(formulaSchema), controller.create);
  router.put("/api/formulas/:id", requireAuth, write, validate(formulaSchema), controller.update);
  router.delete("/api/formulas/:id", requireAuth, write, controller.remove);
}
