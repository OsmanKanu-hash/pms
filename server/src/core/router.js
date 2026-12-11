// A small router for Node's built-in http server.
//
//   router.get("/api/eggs/:id", requireAuth, requirePermission("eggs", "read"), controller.getOne);
//
// Each handler is `async (ctx) => value`. Handlers run in order; the first one
// that returns a value ends the request and that value is sent as JSON.
// Middleware returns nothing and throws an AppError to stop the request.

export function createRouter() {
  const routes = [];

  function add(method, path, ...handlers) {
    const keys = [];
    const source = path.replace(/:([A-Za-z0-9_]+)/g, (_, key) => {
      keys.push(key);
      return "([^/]+)";
    });
    routes.push({ method, pattern: new RegExp(`^${source}/?$`), keys, handlers });
  }

  // Returns { handlers, params }, { methodNotAllowed: true } or null.
  function match(method, pathname) {
    let pathExists = false;
    for (const route of routes) {
      const found = route.pattern.exec(pathname);
      if (!found) continue;
      pathExists = true;
      if (route.method !== method) continue;
      const params = {};
      route.keys.forEach((key, index) => {
        params[key] = decodeURIComponent(found[index + 1]);
      });
      return { handlers: route.handlers, params };
    }
    return pathExists ? { methodNotAllowed: true } : null;
  }

  return {
    match,
    get: (path, ...handlers) => add("GET", path, ...handlers),
    post: (path, ...handlers) => add("POST", path, ...handlers),
    put: (path, ...handlers) => add("PUT", path, ...handlers),
    delete: (path, ...handlers) => add("DELETE", path, ...handlers),
  };
}
