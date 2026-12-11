import { requireAuth } from "../../middleware/requireAuth.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import * as controller from "./analysis.controller.js";

export function registerAnalysisRoutes(router) {
  // The four summary tiles are shown above every page, so every role that can
  // open the dashboard (all of them) can read them.
  router.get("/api/summary", requireAuth, requirePermission("dashboard", "read"), controller.summary);
  router.get("/api/dashboard", requireAuth, requirePermission("dashboard", "read"), controller.dashboard);
  router.get("/api/analysis", requireAuth, requirePermission("analysis", "read"), controller.analysis);
}
