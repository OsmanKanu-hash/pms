import { requireAuth } from "../../middleware/requireAuth.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./users.controller.js";
import { createUserSchema, updateUserSchema } from "./users.schema.js";

export function registerUserRoutes(router) {
  const read = requirePermission("access", "read");
  const write = requirePermission("access", "write");

  router.get("/api/users", requireAuth, read, controller.list);
  router.post("/api/users", requireAuth, write, validate(createUserSchema), controller.create);
  router.put("/api/users/:id", requireAuth, write, validate(updateUserSchema), controller.update);
  router.delete("/api/users/:id", requireAuth, write, controller.remove);
}
