import { daysBetween, shiftDate } from "../../lib/format.js";

// One colour per bird type, used for badges and charts wherever types appear,
// so a type is recognisable at a glance across the app.
export const birdTypeColor = {
  Layers: "var(--brand-500)",
  Broilers: "var(--amber-500)",
  Noilers: "var(--blue-500)",
};

export function colorForBirdType(type) {
  return birdTypeColor[type] ?? "var(--neutral-400)";
}

// Growth stages for each bird type: the same age bands the feeding plan uses
// (dailyFeedGrams in server/src/modules/feeding/feeding.service.js), so a batch
// moves to its next stage on the day its daily feed changes. Layers also get
// "End of lay" from 72 weeks, the age most farms replace a laying flock; it
// does not change their feed.
export const GROWTH_STAGES = {
  Layers: [{ upTo: 6, label: "Chick" }, { upTo: 17, label: "Grower" }, { upTo: 71, label: "Laying" }, { upTo: Infinity, label: "End of lay" }],
  Broilers: [{ upTo: 2, label: "Starter" }, { upTo: 5, label: "Grower" }, { upTo: Infinity, label: "Finisher" }],
  Noilers: [{ upTo: 4, label: "Starter" }, { upTo: 12, label: "Grower" }, { upTo: Infinity, label: "Adult" }],
};

const stagesOf = (birdType) => GROWTH_STAGES[birdType] ?? GROWTH_STAGES.Layers;

// The stage a batch is in at an age in whole weeks.
export function stageFor(birdType, ageWeeks) {
  const stages = stagesOf(birdType);
  return stages.find((stage) => ageWeeks <= stage.upTo) ?? stages.at(-1);
}

// The stage a batch moves into next, and the day it does:
// { label, date: "YYYY-MM-DD", inDays }, or null in its last stage.
// batch needs { birdType, ageWeeks, ageAtArrivalWeeks, arrivalDate }. A batch's
// age in weeks is its age on arrival plus whole weeks since, as on the server.
export function nextStage(batch, today) {
  const stages = stagesOf(batch.birdType);
  const index = stages.findIndex((stage) => batch.ageWeeks <= stage.upTo);
  if (index < 0 || index === stages.length - 1) return null;
  const date = shiftDate(batch.arrivalDate, (stages[index].upTo + 1 - batch.ageAtArrivalWeeks) * 7);
  return { label: stages[index + 1].label, date, inDays: Math.max(daysBetween(today, date), 0) };
}
