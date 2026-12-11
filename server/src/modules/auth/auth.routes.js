import { requireAuth } from "../../middleware/requireAuth.js";
import { validate } from "../../middleware/validate.js";
import * as controller from "./auth.controller.js";
import { loginSchema } from "./auth.schema.js";

export function registerAuthRoutes(router) {
  router.post("/api/auth/login", validate(loginSchema), controller.login);
  router.post("/api/auth/logout", requireAuth, controller.logout);
  router.get("/api/auth/me", requireAuth, controller.me);
}
