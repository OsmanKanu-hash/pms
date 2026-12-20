// One batch as a card on the Birds page: its type (in its own colour) and
// growth stage, how many birds are alive of those registered, a survival bar,
// its age and deaths, and when it moves to its next stage.
//   batch    a described batch ({ birdType, arrivalDate, initialCount, alive, ageWeeks, ... })
//   deaths   deaths recorded in the batch
//   today    "YYYY-MM-DD", for the next stage
//   actions  the edit / delete buttons, or nothing
import { CalendarClock } from "lucide-react";
import { formatNumber, longDate, percentOf, shortDate } from "../../lib/format.js";
import { colorForBirdType, nextStage, stageFor } from "./birdTypes.js";

export function ageText(batch) {
  if (batch.ageWeeks < 2 && batch.ageDays !== undefined) return `${formatNumber(batch.ageDays)} ${batch.ageDays === 1 ? "day" : "days"}`;
  return `${formatNumber(batch.ageWeeks)} ${batch.ageWeeks === 1 ? "week" : "weeks"}`;
}

// "today", "in 8 days" when it is near, otherwise "on Sep 12".
const SOON_DAYS = 60;
function nextWhen(next) {
  if (next.inDays === 0) return "today";
  if (next.inDays <= SOON_DAYS) return `in ${formatNumber(next.inDays)} ${next.inDays === 1 ? "day" : "days"}`;
  return `on ${shortDate(next.date)}`;
}

export default function BatchCard({ batch, deaths, today, actions }) {
  const survival = percentOf(batch.alive, batch.initialCount);
  const stage = stageFor(batch.birdType, batch.ageWeeks);
  const next = nextStage(batch, today);

  return (
    <article className="batch-card" style={{ "--type-color": colorForBirdType(batch.birdType) }}>
      <header className="batch-card-head">
        <div className="batch-card-title">
          <h3>{batch.birdType} <span className="stage-chip">{stage.label}</span></h3>
          <p>Arrived {longDate(batch.arrivalDate)}</p>
        </div>
        {actions}
      </header>

      <p className="batch-card-count">
        <strong>{formatNumber(batch.alive)}</strong>
        <span>alive of {formatNumber(batch.initialCount)}</span>
      </p>

      <div className="batch-card-survival">
        <span>Survival</span>
        <strong>{survival}%</strong>
        <span className="batch-card-meter" aria-hidden="true"><i style={{ width: `${Math.min(survival, 100)}%` }} /></span>
      </div>

      <dl className="batch-card-facts">
        <div>
          <dt>Age</dt>
          <dd>{ageText(batch)}</dd>
        </div>
        <div>
          <dt>Deaths</dt>
          <dd className={deaths > 0 ? "is-danger" : undefined}>{formatNumber(deaths)}</dd>
        </div>
      </dl>

      <p className="batch-card-next">
        <CalendarClock size={14} aria-hidden="true" />
        {next
          ? <span title={longDate(next.date)}>{next.label} {nextWhen(next)}</span>
          : <span>In its last stage</span>}
      </p>
    </article>
  );
}
