import { requireAuth } from "../../middleware/requireAuth.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import * as controller from "./feeding.controller.js";

export function registerFeedingRoutes(router) {
  router.get("/api/feed-plan", requireAuth, requirePermission("feeding", "read"), controller.feedPlan);
}
