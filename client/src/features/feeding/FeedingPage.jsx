// Feeding: how much feed the farm needs today, each batch's share of it, how
// the day's feed splits across feeding times and across bird types. Figures
// are calculated by the server from each batch's bird type and age; nothing
// is entered here. Same layout as the Birds page: on a large enough window the
// page fills it exactly, and the table shows the batches that fit and pages
// through the rest.
import { Bird, CalendarRange, Clock, PieChart, Scale, Sun, Sunrise, Sunset, Wheat } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { BIRD_TYPES } from "@shared/permissions.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import DonutChart from "../../components/charts/DonutChart.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import HeadlineCard from "../../components/HeadlineCard.jsx";
import ListToolbar from "../../components/ListToolbar.jsx";
import Notice from "../../components/Notice.jsx";
import Pagination from "../../components/Pagination.jsx";
import Table from "../../components/Table.jsx";
import { useFitToWindow } from "../../hooks/useFitToWindow.js";
import { useListControls } from "../../hooks/useListControls.js";
import { formatKg, formatNumber, longDate, percentOf } from "../../lib/format.js";
import { GROWTH_STAGES, colorForBirdType, stageFor } from "../birds/birdTypes.js";
import { useFeedPlan } from "./useFeedPlan.js";

const DEFAULT_PAGE_SIZE = 10;
const emptyPlan = { rows: [], birds: 0, total: 0, morning: 0, afternoon: 0, evening: 0 };
const FEEDING_TIMES = [
  { key: "morning", label: "Morning", short: "Morn.", icon: Sunrise },
  { key: "afternoon", label: "Afternoon", short: "Aft.", icon: Sun },
  { key: "evening", label: "Evening", short: "Eve.", icon: Sunset },
];

// The batch's next feed stage and the week it starts, or null in its last stage.
function nextFeedStage(batch) {
  const stages = GROWTH_STAGES[batch.birdType] ?? GROWTH_STAGES.Layers;
  const index = stages.findIndex((stage) => batch.ageWeeks <= stage.upTo);
  if (index < 0 || index === stages.length - 1) return null;
  return { label: stages[index + 1].label, week: stages[index].upTo + 1 };
}

// A headline amount in whole kilograms, with the unit smaller: "2,541 kg".
const kgValue = (kg) => <>{formatNumber(Math.round(kg))}<small className="metric-card-unit"> kg</small></>;

// Kilograms with one decimal and no unit, for the feeding-time columns: "10.0".
const oneDecimal = (kg) => (Number(kg) || 0).toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const wholeKg = (kg) => `${formatNumber(Math.round(kg))} kg`;

const ageText = (weeks) => `${formatNumber(weeks)} ${weeks === 1 ? "week" : "weeks"}`;

export default function FeedingPage() {
  const canRegister = useAuth().canWrite("birds");
  const query = useFeedPlan();
  const plan = query.data ?? emptyPlan;
  const loading = query.isLoading;
  const batchCount = plan.rows.length;
  const gramsPerBird = plan.birds ? Math.round((plan.total * 1000) / plan.birds) : 0;
  const [pageRef, areaRef, fit, rowsThatFit] = useFitToWindow(loading);

  const list = useListControls(plan.rows, {
    pageSize: rowsThatFit ?? DEFAULT_PAGE_SIZE,
    matches: (row, search, type) => (!type || row.batch.birdType === type)
      && (!search || [row.batch.birdType, row.batch.arrivalDate, longDate(row.batch.arrivalDate), ageText(row.batch.ageWeeks), stageFor(row.batch.birdType, row.batch.ageWeeks).label]
        .some((value) => String(value).toLowerCase().includes(search))),
  });

  const byType = useMemo(() => BIRD_TYPES.map((type) => ({
    key: type,
    label: type,
    value: plan.rows.filter((row) => row.batch.birdType === type).reduce((sum, row) => sum + Number(row.total || 0), 0),
    color: colorForBirdType(type),
  })), [plan.rows]);

  const empty = list.isFiltering ? (
    <EmptyState icon={Wheat} title="No matching batches" description="Try a different search or bird type."
      action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
  ) : (
    <EmptyState
      icon={Wheat}
      title="No birds to feed"
      description="Feed is worked out for every batch that has birds alive."
      action={canRegister && <Link className="primary-button" to="/birds">Go to Birds</Link>}
    />
  );

  return (
    <div
      ref={pageRef}
      className={`page-stack record-page feeding ${fit ? "is-fit" : ""}`.trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
      {query.error && <Notice tone="error">{query.error.message}</Notice>}

      <section className="headline-stats" aria-label="Feed totals">
        <HeadlineCard
          label="Feed needed today" icon={Wheat} loading={loading}
          value={kgValue(plan.total)}
          hint={`For ${formatNumber(batchCount)} ${batchCount === 1 ? "batch" : "batches"}`}
        />
        <HeadlineCard
          label="Feed for 7 days" icon={CalendarRange} loading={loading}
          value={kgValue(plan.total * 7)}
          hint="At today's amounts"
        />
        <HeadlineCard
          label="Birds being fed" icon={Bird} loading={loading}
          value={formatNumber(plan.birds)}
          hint="Alive in active batches"
        />
        <HeadlineCard
          label="Average per bird" icon={Scale} loading={loading}
          value={`${formatNumber(gramsPerBird)} g`}
          hint="Each day, across all batches"
        />
      </section>

      <div className="record-layout">
        <Card flush className="record-list" aria-label="Feed by batch">
          <header className="record-list-head">
            <h2 className="card-title">
              <CardHeading icon={Wheat} note={!loading && `${formatNumber(list.filtered.length)} ${list.filtered.length === 1 ? "batch" : "batches"}`}>Feed by batch</CardHeading>
            </h2>
            <p className="record-list-hint">Worked out from each batch's bird type and age</p>
          </header>
          <ListToolbar
            list={list}
            searchLabel="Search batches"
            filterLabel="Bird type"
            allLabel="All bird types"
            filterOptions={BIRD_TYPES.map((type) => ({ value: type, label: type }))}
          />
          <div ref={areaRef} className="record-table">
            <Table
              caption="Feed by batch"
              headers={["Batch", "Feed stage", "Birds", "Daily feed", "Feeding times (kg)"]}
              numericColumns={[2, 3]}
              loading={loading}
              stackOnMobile
              empty={empty}
              rows={list.visible.map((row) => {
                const { batch } = row;
                const next = nextFeedStage(batch);
                const share = percentOf(row.total, plan.total);
                return {
                  key: batch.id,
                  cells: [
                    <span key="batch" className="bird-batch" style={{ "--type-color": colorForBirdType(batch.birdType) }}>
                      <span className="bird-batch-icon" aria-hidden="true"><Bird size={17} /></span>
                      <span className="bird-batch-text">
                        <strong>{batch.birdType}</strong>
                        <span>Arrived {longDate(batch.arrivalDate)}</span>
                      </span>
                    </span>,
                    <span key="stage" className="two-line">
                      <span className="stage-chip">{stageFor(batch.birdType, batch.ageWeeks).label}</span>
                      <span title={next ? `${next.label} feed from week ${next.week}` : "Last feed stage"}>{ageText(batch.ageWeeks)}{next ? ` · ${next.label} at wk ${next.week}` : ""}</span>
                    </span>,
                    <span key="birds" className="two-line">
                      <strong className="alive-figure">{formatNumber(batch.alive)}</strong>
                      <span>{formatNumber(row.gramsPerBird)} g each</span>
                    </span>,
                    <span key="total" className="feed-total">
                      <strong>{formatKg(row.total)}</strong>
                      <span className="feed-share" title={`${share}% of the farm's feed today`}>
                        <span className="feed-bar" aria-hidden="true"><i style={{ width: `${Math.min(share, 100)}%` }} /></span>
                        {share}%
                      </span>
                    </span>,
                    <span key="times" className="feed-times">
                      {FEEDING_TIMES.map((time) => (
                        <span key={time.key}>
                          <span className="feed-times-label" title={time.label}>{time.short}</span>
                          <strong>{oneDecimal(row[time.key])}</strong>
                        </span>
                      ))}
                    </span>,
                  ],
                };
              })}
            />
          </div>
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Feed by batch pages" />}
        </Card>

        <div className="record-aside">
          <Card title={<CardHeading icon={Clock}>By feeding time</CardHeading>} description="The whole farm's feed for today.">
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true">
                <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
              </div>
            ) : plan.total > 0 ? (
              <ol className="feed-time-list">
                {FEEDING_TIMES.map((time) => {
                  const share = percentOf(plan[time.key], plan.total);
                  const Icon = time.icon;
                  return (
                    <li key={time.key} className={`feed-time is-${time.key}`}>
                      <span className="feed-time-icon" aria-hidden="true"><Icon size={18} /></span>
                      <span className="feed-time-text">
                        <strong>{time.label}</strong>
                        <span className="feed-bar" aria-hidden="true"><i style={{ width: `${Math.min(share, 100)}%` }} /></span>
                      </span>
                      <span className="feed-time-value">
                        <strong>{formatKg(plan[time.key])}</strong>
                        <span>{share}% of the day</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="card-empty-text">No feed needed today.</p>
            )}
          </Card>

          <Card title={<CardHeading icon={PieChart}>By bird type</CardHeading>} description="Today's feed, by bird type.">
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true"><span className="loading-skeleton" /><span className="loading-skeleton" /></div>
            ) : plan.total > 0 ? (
              <DonutChart segments={byType} formatValue={wholeKg} centerLabel="Feed today" caption="Today's feed by bird type" shareInLegend />
            ) : (
              <p className="card-empty-text">No feed needed today.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
