// requirePermission("eggs", "write") rejects users whose role does not allow it.
// Must run after requireAuth.
import { canRead, canWrite } from "../../../shared/permissions.js";
import { AppError } from "../utils/AppError.js";

export function hasPermission(user, area, level) {
  return level === "write" ? canWrite(user.role, area) : canRead(user.role, area);
}

export function assertPermission(user, area, level) {
  if (!hasPermission(user, area, level)) throw AppError.forbidden();
}

// Passes if the user can read at least one of the areas.
export function requireAnyRead(...areas) {
  return async function checkAnyRead(ctx) {
    if (!areas.some((area) => hasPermission(ctx.user, area, "read"))) throw AppError.forbidden();
  };
}

export function requirePermission(area, level = "read") {
  return async function checkPermission(ctx) {
    assertPermission(ctx.user, area, level);
  };
}
