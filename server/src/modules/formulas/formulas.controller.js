import * as service from "./formulas.service.js";

export function list() {
  return service.list();
}

export function create(ctx) {
  ctx.status = 201;
  return service.create(ctx.body);
}

export function update(ctx) {
  return service.update(ctx.params.id, ctx.body);
}

export async function remove(ctx) {
  await service.remove(ctx.params.id);
  return { ok: true };
}
