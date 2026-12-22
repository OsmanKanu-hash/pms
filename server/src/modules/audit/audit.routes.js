import { requireAuth } from "../../middleware/requireAuth.js";
import { requirePermission } from "../../middleware/requirePermission.js";
import * as controller from "./audit.controller.js";

// Read-only on purpose: there is no route to add, edit or delete an entry.
// Entries are written by the other modules as they make changes.
export function registerAuditRoutes(router) {
  const read = requirePermission("audit", "read");

  router.get("/api/audit-log", requireAuth, read, controller.list);
  router.get("/api/audit-log/overview", requireAuth, read, controller.overview);
}
