// Builds the request handler: registers every module's routes, then for each
// request finds the route, runs its handlers and sends the result as JSON.
import { env } from "./config/env.js";
import { readJsonBody, sendEmpty, sendJson } from "./core/http.js";
import { createRouter } from "./core/router.js";
import { serveStatic } from "./core/static.js";
import { handleError } from "./middleware/errorHandler.js";
import { registerAnalysisRoutes } from "./modules/analysis/analysis.routes.js";
import { registerAuditRoutes } from "./modules/audit/audit.routes.js";
import { registerAuthRoutes } from "./modules/auth/auth.routes.js";
import { registerFeedingRoutes } from "./modules/feeding/feeding.routes.js";
import { registerBatchRoutes } from "./modules/batches/batches.routes.js";
import { registerEggRoutes } from "./modules/eggs/eggs.routes.js";
import { registerFormulaRoutes } from "./modules/formulas/formulas.routes.js";
import { registerHealthRoutes } from "./modules/health/health.routes.js";
import { registerMortalityRoutes } from "./modules/mortality/mortality.routes.js";
import { registerTransactionRoutes } from "./modules/transactions/transactions.routes.js";
import { registerUserRoutes } from "./modules/users/users.routes.js";
import { registerVaccineRoutes } from "./modules/vaccines/vaccines.routes.js";
import { AppError } from "./utils/AppError.js";

const BODY_METHODS = new Set(["POST", "PUT", "PATCH"]);

// In development, prints one line per API request: method, path, status, time taken.
// Set LOG_REQUEST_START=1 to also print when each request arrives.
function logRequest(req, res) {
  if (env.isProduction || !req.url.startsWith("/api/")) return;
  const started = Date.now();
  const path = req.url.split("?")[0];
  if (process.env.LOG_REQUEST_START) console.log(`--> ${req.method} ${path}`);
  res.on("finish", () => console.log(`${req.method} ${path} ${res.statusCode} ${Date.now() - started}ms`));
  res.on("close", () => {
    if (!res.writableFinished) console.log(`${req.method} ${path} closed by the client after ${Date.now() - started}ms`);
  });
}

export function createApp() {
  const router = createRouter();

  registerHealthRoutes(router);
  registerAuthRoutes(router);
  registerUserRoutes(router);
  registerBatchRoutes(router);
  registerMortalityRoutes(router);
  registerEggRoutes(router);
  registerTransactionRoutes(router);
  registerVaccineRoutes(router);
  registerFormulaRoutes(router);
  registerFeedingRoutes(router);
  registerAnalysisRoutes(router);
  registerAuditRoutes(router);

  return async function handleRequest(req, res) {
    logRequest(req, res);
    try {
      const url = new URL(req.url, "http://localhost");

      if (!url.pathname.startsWith("/api/")) {
        if (await serveStatic(req, res, url.pathname)) return;
        throw AppError.notFound();
      }

      const route = router.match(req.method, url.pathname);
      if (!route) throw AppError.notFound("This API endpoint does not exist.");
      if (route.methodNotAllowed) throw new AppError(405, "Method not allowed.");

      const ctx = {
        req,
        res,
        params: route.params,
        query: Object.fromEntries(url.searchParams),
        body: BODY_METHODS.has(req.method) ? await readJsonBody(req) : {},
        user: null, // set by requireAuth
        status: 200, // a controller may set ctx.status = 201
      };

      for (const handler of route.handlers) {
        const result = await handler(ctx);
        if (result !== undefined) {
          sendJson(res, ctx.status, result);
          return;
        }
      }
      sendEmpty(res);
    } catch (error) {
      handleError(error, req, res);
    }
  };
}
