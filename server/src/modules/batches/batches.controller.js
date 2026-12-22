import * as service from "./batches.service.js";

export function list(ctx) {
  return service.list({ includeArchived: ctx.query.include === "archived" });
}

export function create(ctx) {
  ctx.status = 201;
  return service.create(ctx.body, ctx.user);
}

export function update(ctx) {
  return service.update(ctx.params.id, ctx.body, ctx.user);
}

export function remove(ctx) {
  return service.remove(ctx.params.id, ctx.user);
}
