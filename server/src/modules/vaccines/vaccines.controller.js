import * as service from "./vaccines.service.js";

export function listForBatch(ctx) {
  return service.listForBatch(ctx.params.id);
}

export function setCompleted(ctx) {
  return service.setCompleted(ctx.params.id, ctx.params.vaccineId, ctx.body.completed, ctx.user);
}
