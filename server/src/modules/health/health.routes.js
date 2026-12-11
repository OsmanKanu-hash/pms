// GET /api/health - confirms the server is up and whether it can reach Supabase.
import { isDatabaseConfigured, query } from "../../config/db.js";

async function getHealth() {
  if (!isDatabaseConfigured()) return { status: "ok", database: "not configured" };
  try {
    await query("select 1");
    return { status: "ok", database: "connected" };
  } catch (error) {
    return { status: "ok", database: "unreachable", reason: error.message };
  }
}

export function registerHealthRoutes(router) {
  router.get("/api/health", getHealth);
}
