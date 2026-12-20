// Feed calculations. Pure functions: no database, so they are easy to test.
import { currentAgeWeeks, daysBetween } from "../../utils/dates.js";

// Share of the day's feed given at each feeding time.
export const FEED_SPLIT = { morning: 0.36, afternoon: 0.28, evening: 0.36 };

// Grams of feed per bird per day, by bird type and age in weeks.
export function dailyFeedGrams(birdType, ageWeeks) {
  if (birdType === "Broilers") {
    if (ageWeeks <= 2) return 35;
    if (ageWeeks <= 5) return 95;
    return 145;
  }
  if (birdType === "Noilers") {
    if (ageWeeks <= 4) return 45;
    if (ageWeeks <= 12) return 85;
    return 115;
  }
  // Layers
  if (ageWeeks <= 6) return 45;
  if (ageWeeks <= 17) return 80;
  return 120;
}

const round = (value) => Math.round(value * 1000) / 1000;

function splitByTime(totalKg) {
  return {
    total: round(totalKg),
    morning: round(totalKg * FEED_SPLIT.morning),
    afternoon: round(totalKg * FEED_SPLIT.afternoon),
    evening: round(totalKg * FEED_SPLIT.evening),
  };
}

// The day after `key` ("YYYY-MM-DD").
function nextDay(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

// Feed needed by each batch on each day from `from` to `to` (inclusive): each
// batch from the day it arrived, with the birds alive that day (initial count
// less the deaths up to and including that day) and its age that day.
// batches: { id, birdType, initialCount, arrivalDate, ageAtArrivalWeeks }
// deaths:  [{ batchId, recordedOn, deaths }]
// Returns [{ batchId, date, kg }] for the days a batch had birds.
export function feedByDay(batches = [], deaths = [], from, to) {
  const rows = [];
  for (const batch of batches) {
    const own = deaths
      .filter((record) => record.batchId === batch.id && record.recordedOn <= to)
      .sort((left, right) => left.recordedOn.localeCompare(right.recordedOn));
    const start = batch.arrivalDate > from ? batch.arrivalDate : from;
    let dead = 0;
    let next = 0;
    for (let day = start; day <= to; day = nextDay(day)) {
      while (next < own.length && own[next].recordedOn <= day) dead += Number(own[next++].deaths) || 0;
      const alive = Math.max(batch.initialCount - dead, 0);
      if (alive) rows.push({ batchId: batch.id, date: day, kg: round((alive * dailyFeedGrams(batch.birdType, currentAgeWeeks(batch, day))) / 1000) });
    }
  }
  return rows;
}

// The same, added up: { total, days } (total in kg).
export function feedForPeriod(batches = [], deaths = [], from, to) {
  const totalKg = feedByDay(batches, deaths, from, to).reduce((sum, row) => sum + row.kg, 0);
  return { total: round(totalKg), days: Math.max(daysBetween(from, to) + 1, 0) };
}

// batches: described batches (with alive and ageWeeks). Each batch is
// calculated from its own type and age, then the batches are added together.
export function buildFeedPlan(batches = []) {
  const rows = batches
    .filter((batch) => batch.alive > 0)
    .map((batch) => {
      const gramsPerBird = dailyFeedGrams(batch.birdType, batch.ageWeeks);
      return {
        batch: { id: batch.id, birdType: batch.birdType, arrivalDate: batch.arrivalDate, ageWeeks: batch.ageWeeks, alive: batch.alive },
        gramsPerBird,
        ...splitByTime((batch.alive * gramsPerBird) / 1000),
      };
    });
  const totalKg = rows.reduce((sum, row) => sum + (row.batch.alive * row.gramsPerBird) / 1000, 0);
  return {
    rows,
    birds: rows.reduce((sum, row) => sum + row.batch.alive, 0),
    ...splitByTime(totalKg),
  };
}
