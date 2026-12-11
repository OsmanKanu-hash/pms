import * as batches from "../batches/batches.service.js";
import { buildFeedPlan } from "./feeding.service.js";

export async function feedPlan() {
  return buildFeedPlan(await batches.list());
}
