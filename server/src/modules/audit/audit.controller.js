import * as service from "./audit.service.js";

export function list(ctx) {
  return service.list(ctx.query);
}

export function overview(ctx) {
  return service.overview(ctx.query);
}
