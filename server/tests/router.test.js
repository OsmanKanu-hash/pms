import assert from "node:assert/strict";
import { test } from "node:test";
import { createRouter } from "../src/core/router.js";

test("matches a static path and returns its handlers", () => {
  const router = createRouter();
  const handler = () => "ok";
  router.get("/api/eggs", handler);
  assert.deepEqual(router.match("GET", "/api/eggs"), { handlers: [handler], params: {} });
});

test("extracts path parameters", () => {
  const router = createRouter();
  router.put("/api/batches/:id/vaccinations/:vaccineId", () => {});
  const route = router.match("PUT", "/api/batches/abc/vaccinations/42");
  assert.deepEqual(route.params, { id: "abc", vaccineId: "42" });
});

test("reports a known path with the wrong method", () => {
  const router = createRouter();
  router.get("/api/eggs", () => {});
  assert.deepEqual(router.match("DELETE", "/api/eggs"), { methodNotAllowed: true });
});

test("returns null for an unknown path", () => {
  const router = createRouter();
  router.get("/api/eggs", () => {});
  assert.equal(router.match("GET", "/api/eggs/1/extra"), null);
});
