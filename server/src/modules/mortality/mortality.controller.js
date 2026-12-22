import * as service from "./mortality.service.js";

export function list() {
  return service.list();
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
