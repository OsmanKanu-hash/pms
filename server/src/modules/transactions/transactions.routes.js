import { requireAuth } from "../../middleware/requireAuth.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./transactions.controller.js";
import { createTransactionSchema, updateTransactionSchema } from "./transactions.schema.js";

// Permission checks are inside the service: they depend on whether the record
// is income or expenditure.
export function registerTransactionRoutes(router) {
  router.get("/api/transactions", requireAuth, controller.list);
  router.post("/api/transactions", requireAuth, validate(createTransactionSchema), controller.create);
  router.put("/api/transactions/:id", requireAuth, validate(updateTransactionSchema), controller.update);
  router.delete("/api/transactions/:id", requireAuth, controller.remove);
}
