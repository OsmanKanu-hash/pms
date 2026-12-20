// Birds: headline totals, the batch table (search, filter, pages), the flock's
// mix by type and the stage changes coming up. Batches are added and edited in
// a dialog. On a large enough window the page fills it exactly: the table shows
// as many batches as fit and pages through the rest, so nothing scrolls.
import { Bird, CalendarClock, Egg, HeartPulse, PieChart, Plus, Skull } from "lucide-react";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { BIRD_TYPES } from "@shared/permissions.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import DonutChart from "../../components/charts/DonutChart.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ListToolbar from "../../components/ListToolbar.jsx";
import Notice from "../../components/Notice.jsx";
import Pagination from "../../components/Pagination.jsx";
import RowActions from "../../components/RowActions.jsx";
import Table from "../../components/Table.jsx";
import { useListControls } from "../../hooks/useListControls.js";
import { useRecordDialog } from "../../hooks/useRecordDialog.js";
import PageActions from "../../layout/PageActions.jsx";
import { formatNumber, longDate, percentOf, shortDate, today } from "../../lib/format.js";
import BatchForm from "./BatchForm.jsx";
import { colorForBirdType, nextStage, stageFor } from "./birdTypes.js";
import { useBatchMutations, useBatches } from "./useBatches.js";

const deathsIn = (batch) => Number(batch.deaths ?? Math.max(0, Number(batch.initialCount || 0) - Number(batch.alive || 0)));

const UPCOMING_LIMIT = 5;

// Window-sized layout (see useFitToWindow).
const FIT_MIN_WIDTH = 1201; // narrower, the side cards move under the table
const FIT_BOTTOM_GAP = 20;
const FIT_MIN_HEIGHT = 560; // shorter windows scroll as usual (room for about three rows)
const FIT_MIN_ROWS = 3;
const ROW_HEIGHT = 64; // a table row, as styled in components.css (.birds-table)
const DEFAULT_PAGE_SIZE = 10;
const UPCOMING_ROW_HEIGHT = 70; // a Coming up row and the gap after it

// Survival: 95% and over is good, 90% and over fair, under 90% low.
const survivalTone = (rate) => (rate >= 95 ? "good" : rate >= 90 ? "fair" : "low");

// When the next stage starts: "today", "in 8 days" when near, otherwise "· Sep 12".
const SOON_DAYS = 60;
function nextWhen(next) {
  if (next.inDays === 0) return "today";
  if (next.inDays <= SOON_DAYS) return `in ${formatNumber(next.inDays)} ${next.inDays === 1 ? "day" : "days"}`;
  return `· ${shortDate(next.date)}`;
}

function ageText(batch) {
  if (batch.ageWeeks < 2 && batch.ageDays !== undefined) return `${formatNumber(batch.ageDays)} ${batch.ageDays === 1 ? "day" : "days"}`;
  return `${formatNumber(batch.ageWeeks)} ${batch.ageWeeks === 1 ? "week" : "weeks"}`;
}

// How many items of a list fit in its box while the page is window-sized
// (null otherwise, to show them all).
function useItemsThatFit(fit, itemHeight) {
  const ref = useRef(null);
  const [count, setCount] = useState(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!fit || !box) return setCount(null);
    const measure = () => setCount(Math.max(1, Math.floor((box.clientHeight + 8) / itemHeight)));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [fit, itemHeight]);
  return [ref, count];
}

// Sizes the page to the window on wide screens, and works out how many table
// rows fit in the space the table is given. Returns [pageRef, tableAreaRef,
// fit ({ height, marginBottom } or null), rows that fit (or null)]. A row's
// height does not depend on how many rows there are, so counting cannot loop.
function useFitToWindow(watch) {
  const pageRef = useRef(null);
  const areaRef = useRef(null);
  const [fit, setFit] = useState(null);
  const [rows, setRows] = useState(null);

  useLayoutEffect(() => {
    const measure = () => {
      const page = pageRef.current;
      if (!page || window.innerWidth < FIT_MIN_WIDTH) return setFit(null);
      const top = page.getBoundingClientRect().top + window.scrollY;
      const frame = page.closest(".app-content-inner");
      const framePadding = frame ? parseFloat(getComputedStyle(frame).paddingBottom) || 0 : 0;
      const height = Math.floor(window.innerHeight - top - FIT_BOTTOM_GAP);
      if (height < FIT_MIN_HEIGHT) return setFit(null);
      // The negative margin cancels the page frame's bottom padding, leaving FIT_BOTTOM_GAP.
      return setFit({ height, marginBottom: FIT_BOTTOM_GAP - framePadding });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [watch]);

  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!fit || !area) return setRows(null);
    const count = () => {
      const head = area.querySelector("thead")?.offsetHeight ?? 44;
      setRows(Math.max(FIT_MIN_ROWS, Math.floor((area.clientHeight - head) / ROW_HEIGHT)));
    };
    count();
    const observer = new ResizeObserver(count);
    observer.observe(area);
    return () => observer.disconnect();
  }, [fit]);

  return [pageRef, areaRef, fit, fit ? rows : null];
}

function validate(values) {
  const count = Number(values.initialCount);
  const age = Number(values.ageAtArrivalWeeks);
  return {
    initialCount: (!values.initialCount || count < 1 || !Number.isInteger(count)) && "Enter a whole number of at least 1 bird.",
    arrivalDate: (!values.arrivalDate || values.arrivalDate > today()) && "Choose today or an earlier date.",
    ageAtArrivalWeeks: (values.ageAtArrivalWeeks === "" || age < 0 || !Number.isInteger(age)) && "Enter a whole number of weeks, starting at 0.",
  };
}

// One headline total, in the dashboard's deep green card.
function BirdStat({ label, icon: Icon, value, hint, loading }) {
  return (
    <article className="metric-card">
      <div className="metric-card-text">
        <span className="metric-card-label">{label}</span>
        {loading
          ? <span className="loading-skeleton metric-card-skeleton" aria-hidden="true" />
          : <strong className="metric-card-value">{value}</strong>}
        <span className="metric-card-change">{loading ? <span className="visually-hidden">Loading</span> : hint}</span>
      </div>
      <span className="metric-card-icon" aria-hidden="true"><Icon size={26} strokeWidth={1.7} /></span>
    </article>
  );
}

function CardHeading({ icon: Icon, children, note }) {
  return (
    <>
      <span className="card-title-icon" aria-hidden="true"><Icon size={16} /></span>
      {children}
      {note && <span className="card-title-note">{note}</span>}
    </>
  );
}

// "2027-01-04" -> "Jan", for the date tiles.
const monthName = (dateKey) => new Date(Number(dateKey.slice(0, 4)), Number(dateKey.slice(5, 7)) - 1, 1).toLocaleDateString(undefined, { month: "short" });

export default function BirdsPage() {
  const canEdit = useAuth().canWrite("birds");
  const batchesQuery = useBatches();
  const batches = useMemo(() => batchesQuery.data ?? [], [batchesQuery.data]);
  const loading = batchesQuery.isLoading;
  const day = today();
  const [pageRef, areaRef, fit, rowsThatFit] = useFitToWindow(loading);
  const [upcomingRef, upcomingThatFit] = useItemsThatFit(fit, UPCOMING_ROW_HEIGHT);

  const editor = useRecordDialog({
    mutations: useBatchMutations(),
    createEmpty: () => ({ birdType: "Layers", initialCount: "", arrivalDate: today(), ageAtArrivalWeeks: "" }),
    validate,
    toPayload: (values) => ({
      birdType: values.birdType,
      initialCount: Number(values.initialCount),
      arrivalDate: values.arrivalDate,
      ageAtArrivalWeeks: Number(values.ageAtArrivalWeeks),
    }),
    messages: { created: "Bird batch registered.", updated: "Batch details saved.", removed: "Batch removed." },
  });

  const list = useListControls(batches, {
    pageSize: rowsThatFit ?? DEFAULT_PAGE_SIZE,
    matches: (batch, query, type) => (!type || batch.birdType === type)
      && (!query || [batch.birdType, batch.arrivalDate, longDate(batch.arrivalDate), batch.initialCount, batch.alive, `${batch.ageWeeks} weeks`, stageFor(batch.birdType, batch.ageWeeks).label]
        .some((value) => String(value).toLowerCase().includes(query))),
  });

  const totals = useMemo(() => batches.reduce((sum, batch) => {
    sum.registered += Number(batch.initialCount || 0);
    sum.alive += Number(batch.alive || 0);
    sum.deaths += deathsIn(batch);
    if (batch.birdType === "Layers") {
      sum.layers += Number(batch.alive || 0);
      sum.layerBatches += 1;
    }
    return sum;
  }, { registered: 0, alive: 0, deaths: 0, layers: 0, layerBatches: 0 }), [batches]);

  const mix = useMemo(() => BIRD_TYPES.map((type) => ({
    key: type,
    label: type,
    value: batches.filter((batch) => batch.birdType === type).reduce((sum, batch) => sum + Number(batch.alive || 0), 0),
    color: colorForBirdType(type),
  })), [batches]);

  const upcoming = useMemo(() => batches
    .map((batch) => ({ batch, next: nextStage(batch, day) }))
    .filter((item) => item.next)
    .sort((a, b) => a.next.inDays - b.next.inDays)
    .slice(0, UPCOMING_LIMIT), [batches, day]);

  const recordButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate()}>
      <Plus size={16} aria-hidden="true" />
      Record new birds
    </button>
  );

  const actionsFor = (batch) => canEdit && (
    <RowActions
      label={`${batch.birdType} batch from ${shortDate(batch.arrivalDate)}`}
      onEdit={() => editor.openEdit(batch.id, {
        birdType: batch.birdType,
        initialCount: String(batch.initialCount),
        arrivalDate: batch.arrivalDate,
        ageAtArrivalWeeks: String(batch.ageAtArrivalWeeks),
      })}
      onDelete={() => editor.removeRecord(batch.id)}
      confirmTitle="Remove this batch?"
      confirmMessage="A batch that has egg, mortality or vaccination records is archived instead of deleted, so its history is kept."
      confirmLabel="Remove batch"
    />
  );

  const empty = list.isFiltering ? (
    <EmptyState icon={Bird} title="No matching batches" description="Try a different search or bird type."
      action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
  ) : (
    <EmptyState icon={Bird} title="No batches yet"
      description={canEdit ? "Record your first arrival to start tracking your flock." : "Batches appear here once they are registered."}
      action={canEdit && recordButton} />
  );

  const survival = percentOf(totals.alive, totals.registered);

  return (
    <div
      ref={pageRef}
      className={`page-stack birds ${fit ? "is-fit" : ""}`.trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
      {canEdit && <PageActions>{recordButton}</PageActions>}

      {batchesQuery.error && <Notice tone="error">{batchesQuery.error.message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="birds-stats" aria-label="Bird totals">
        <BirdStat label="Live birds" icon={HeartPulse} value={formatNumber(totals.alive)} hint={`${survival}% of all birds registered`} loading={loading} />
        <BirdStat label="Birds registered" icon={Bird} value={formatNumber(totals.registered)} hint={`Across ${formatNumber(batches.length)} ${batches.length === 1 ? "batch" : "batches"}`} loading={loading} />
        <BirdStat label="Deaths recorded" icon={Skull} value={formatNumber(totals.deaths)} hint={`${percentOf(totals.deaths, totals.registered)}% of registered birds`} loading={loading} />
        <BirdStat label="Layers alive" icon={Egg} value={formatNumber(totals.layers)} hint={`In ${formatNumber(totals.layerBatches)} layer ${totals.layerBatches === 1 ? "batch" : "batches"}`} loading={loading} />
      </section>

      <div className="birds-layout">
        <Card flush className="birds-list" aria-label="Bird batches">
          <header className="birds-list-head">
            <h2 className="card-title">
              <CardHeading icon={Bird} note={!loading && `${formatNumber(list.filtered.length)} ${list.filtered.length === 1 ? "batch" : "batches"}`}>Bird batches</CardHeading>
            </h2>
            <p className="birds-legend" aria-hidden="true">
              <span className="is-good">95%+</span><span className="is-fair">90–95%</span><span className="is-low">Under 90%</span>
            </p>
          </header>
          <ListToolbar
            list={list}
            searchLabel="Search batches"
            filterLabel="Bird type"
            allLabel="All bird types"
            filterOptions={BIRD_TYPES.map((type) => ({ value: type, label: type }))}
          />
          <div ref={areaRef} className="birds-table">
            <Table
              caption="Bird batches"
              headers={["Batch", "Age", "Stage", "Alive", "Survival", "Deaths"]}
              numericColumns={[3, 4, 5]}
              showActions={canEdit}
              loading={loading}
              stackOnMobile
              empty={empty}
              rows={list.visible.map((batch) => {
                const rate = percentOf(batch.alive, batch.initialCount);
                const deaths = deathsIn(batch);
                const next = nextStage(batch, day);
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
                    <span key="age" className="two-line">
                      <strong>{ageText(batch)}</strong>
                      {batch.ageDays !== undefined && batch.ageWeeks >= 2 && <span>{formatNumber(batch.ageDays)} days old</span>}
                    </span>,
                    <span key="stage" className="two-line">
                      <span className="stage-chip">{stageFor(batch.birdType, batch.ageWeeks).label}</span>
                      <span title={next ? longDate(next.date) : undefined}>
                        {next ? `${next.label} ${nextWhen(next)}` : "Last stage"}
                      </span>
                    </span>,
                    <span key="alive" className="two-line">
                      <strong className="alive-figure">{formatNumber(batch.alive)}</strong>
                      <span>of {formatNumber(batch.initialCount)}</span>
                    </span>,
                    <span key="survival" className={`survival-cell is-${survivalTone(rate)}`}>
                      <span className="survival-cell-bar" aria-hidden="true"><i style={{ width: `${Math.min(rate, 100)}%` }} /></span>
                      <strong>{rate}%</strong>
                    </span>,
                    deaths > 0
                      ? <span key="deaths" className="death-pill">{formatNumber(deaths)}</span>
                      : <span key="deaths" className="cell-muted">None</span>,
                  ],
                  actions: actionsFor(batch),
                };
              })}
            />
          </div>
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Bird batch pages" />}
        </Card>

        <div className="birds-aside">
          <Card title={<CardHeading icon={PieChart}>Flock mix</CardHeading>} description="Birds alive today, by type.">
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true">
                <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
              </div>
            ) : totals.alive > 0 ? (
              <DonutChart segments={mix} formatValue={formatNumber} centerLabel="Live birds" caption="Live birds by type" />
            ) : (
              <p className="card-empty-text">No live birds recorded yet.</p>
            )}
          </Card>

          <Card title={<CardHeading icon={CalendarClock}>Coming up</CardHeading>} description="The next stage for each batch.">
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true"><span className="loading-skeleton" /><span className="loading-skeleton" /></div>
            ) : upcoming.length ? (
              <div ref={upcomingRef} className="upcoming-box">
                <ol className="upcoming-list">
                  {upcoming.slice(0, upcomingThatFit ?? upcoming.length).map(({ batch, next }) => (
                    <li key={batch.id} style={{ "--type-color": colorForBirdType(batch.birdType) }}>
                      <span className="upcoming-date" aria-hidden="true">
                        <strong>{Number(next.date.slice(8))}</strong>
                        <span>{monthName(next.date)}</span>
                      </span>
                      <span className="upcoming-text">
                        <strong>{batch.birdType} · {next.label}</strong>
                        <span>
                          <span className="visually-hidden">{shortDate(next.date)}, </span>
                          <span className={`upcoming-when ${next.inDays <= 7 ? "is-soon" : ""}`.trim()}>
                            {next.inDays === 0 ? "Today" : `In ${formatNumber(next.inDays)} ${next.inDays === 1 ? "day" : "days"}`}
                          </span>
                          {" · "}{formatNumber(batch.alive)} birds
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <p className="card-empty-text">{batches.length ? "Every batch is in its last stage." : "Stage changes appear here once batches are registered."}</p>
            )}
          </Card>
        </div>
      </div>

      <Dialog
        open={editor.isOpen}
        title={editor.isEditing ? "Edit bird batch" : "Record new birds"}
        description={editor.isEditing ? "Correct the details of this batch." : "Add the details of a new arrival."}
        onClose={editor.close}
        dismissible={!editor.isSaving}
      >
        <BatchForm editor={editor} />
      </Dialog>
    </div>
  );
}
