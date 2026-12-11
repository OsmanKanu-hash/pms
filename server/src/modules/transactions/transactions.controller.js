import * as service from "./transactions.service.js";

export function list(ctx) {
  return service.list(ctx.query.kind, ctx.user);
}

export function create(ctx) {
  ctx.status = 201;
  return service.create(ctx.body, ctx.user);
}

export function update(ctx) {
  return service.update(ctx.params.id, ctx.body, ctx.user);
}

export async function remove(ctx) {
  await service.remove(ctx.params.id, ctx.user);
  return { ok: true };
}
