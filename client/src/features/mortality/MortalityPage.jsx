// Mortality: recent losses and the overall rate, the records (search, filter
// by bird type, pages), the main causes as a ring and each batch's losses.
// Records are added and edited in a dialog. Same layout as the Birds page: on
// a large enough window it fills the window, and the table shows the records
// that fit and pages through the rest, so nothing scrolls.
import { Bird, CalendarDays, Layers, Percent, PieChart, Plus, Skull, Stethoscope } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { BIRD_TYPES } from "@shared/permissions.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import DonutChart from "../../components/charts/DonutChart.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import HeadlineCard from "../../components/HeadlineCard.jsx";
import ListToolbar from "../../components/ListToolbar.jsx";
import Notice from "../../components/Notice.jsx";
import Pagination from "../../components/Pagination.jsx";
import RowActions from "../../components/RowActions.jsx";
import Table from "../../components/Table.jsx";
import { useFitToWindow, useItemsThatFit } from "../../hooks/useFitToWindow.js";
import { useListControls } from "../../hooks/useListControls.js";
import { useRecordDialog } from "../../hooks/useRecordDialog.js";
import PageActions from "../../layout/PageActions.jsx";
import { batchLabel, formatNumber, longDate, percentOf, shiftDate, today } from "../../lib/format.js";
import { colorForBirdType } from "../birds/birdTypes.js";
import { useBatches } from "../birds/useBatches.js";
import MortalityForm from "./MortalityForm.jsx";
import { useMortality, useMortalityMutations } from "./useMortality.js";

const TOP_CAUSES = 4; // named in the ring; the rest are grouped as "Other causes"
const DEFAULT_PAGE_SIZE = 10;
const BATCH_ROW_HEIGHT = 58; // a row in "Losses by batch" and the gap after it
const MORE_LINK_HEIGHT = 32; // the "+2 more on the Birds page" line and the space above it
// The causes' colours, in order, in the ring and beside each cause in the table
// (the app's chart palette, checked for colour-blind separation).
const CAUSE_COLORS = ["#e64980", "#f59f00", "#7c4dff", "#3b82f6"];
const OTHER_COLOR = "var(--neutral-400)";

// Survival: 95% and over is good, 90% and over fair, under 90% low (as on the Birds page).
const survivalTone = (rate) => (rate >= 95 ? "good" : rate >= 90 ? "fair" : "low");
const causeKey = (cause) => cause.trim().toLowerCase();
const weekday = (dateKey) => { const [year, month, day] = dateKey.split("-").map(Number); return new Date(year, month - 1, day).toLocaleDateString(undefined, { weekday: "long" }); };

function validate(values) {
  const deaths = Number(values.deaths);
  return {
    batchId: !values.batchId && "Choose the batch these birds belonged to.",
    recordedOn: (!values.recordedOn || values.recordedOn > today()) && "Choose today or an earlier date.",
    deaths: (!values.deaths || deaths < 1 || !Number.isInteger(deaths)) && "Enter a whole number of at least 1 bird.",
    cause: !values.cause.trim() && "Enter the cause of death, or \"Unknown\".",
  };
}

const sumDeaths = (records) => records.reduce((sum, record) => sum + Number(record.deaths || 0), 0);

export default function MortalityPage() {
  const canEdit = useAuth().canWrite("mortality");
  const batchesQuery = useBatches();
  const mortalityQuery = useMortality();
  const batches = useMemo(() => batchesQuery.data ?? [], [batchesQuery.data]);
  const records = useMemo(() => mortalityQuery.data ?? [], [mortalityQuery.data]);
  const loading = mortalityQuery.isLoading || batchesQuery.isLoading;
  const date = today();
  const [pageRef, areaRef, fit, rowsThatFit] = useFitToWindow(loading);

  const editor = useRecordDialog({
    mutations: useMortalityMutations(),
    createEmpty: () => ({ batchId: "", recordedOn: today(), deaths: "", cause: "" }),
    validate,
    toPayload: (values) => ({ batchId: values.batchId, recordedOn: values.recordedOn, deaths: Number(values.deaths), cause: values.cause.trim() }),
    messages: { created: "Deaths recorded.", updated: "Mortality record saved.", removed: "Mortality record deleted." },
  });

  const list = useListControls(records, {
    pageSize: rowsThatFit ?? DEFAULT_PAGE_SIZE,
    matches: (record, query, type) => (!type || record.birdType === type)
      && (!query || [longDate(record.recordedOn), record.recordedOn, weekday(record.recordedOn), batchLabel(record), record.cause, record.deaths]
        .some((value) => String(value).toLowerCase().includes(query))),
  });

  // Causes grouped regardless of capitals or spacing, largest first.
  const causes = useMemo(() => {
    const groups = new Map();
    records.forEach((record) => {
      const key = record.cause.trim().toLowerCase();
      const group = groups.get(key) ?? { label: record.cause.trim(), value: 0 };
      group.value += Number(record.deaths || 0);
      groups.set(key, group);
    });
    return [...groups.values()].sort((left, right) => right.value - left.value);
  }, [records]);

  const stats = useMemo(() => {
    const thisWeek = records.filter((record) => record.recordedOn > shiftDate(date, -7) && record.recordedOn <= date);
    const weekBefore = records.filter((record) => record.recordedOn > shiftDate(date, -14) && record.recordedOn <= shiftDate(date, -7));
    const thisMonth = records.filter((record) => record.recordedOn >= `${date.slice(0, 7)}-01` && record.recordedOn <= date);
    const registered = batches.reduce((sum, batch) => sum + Number(batch.initialCount || 0), 0);
    const batchDeaths = batches.reduce((sum, batch) => sum + Number(batch.deaths ?? 0), 0);
    return {
      week: sumDeaths(thisWeek),
      weekBefore: sumDeaths(weekBefore),
      month: sumDeaths(thisMonth),
      monthRecords: thisMonth.length,
      rate: percentOf(batchDeaths, registered),
    };
  }, [records, batches, date]);

  // The top causes keep their colour everywhere; the rest share the "other" grey.
  const causeColor = useMemo(() => new Map(causes.slice(0, TOP_CAUSES).map((cause, index) => [causeKey(cause.label), CAUSE_COLORS[index]])), [causes]);
  const causeSegments = useMemo(() => {
    const named = causes.slice(0, TOP_CAUSES).map((cause, index) => ({ key: cause.label, label: cause.label, value: cause.value, color: CAUSE_COLORS[index] }));
    const other = causes.slice(TOP_CAUSES).reduce((sum, cause) => sum + cause.value, 0);
    return other ? [...named, { key: "other", label: "Other causes", value: other, color: OTHER_COLOR }] : named;
  }, [causes]);
  const totalDeaths = causes.reduce((sum, cause) => sum + cause.value, 0);

  // Each batch's losses and survival, most losses first.
  const batchById = useMemo(() => new Map(batches.map((batch) => [batch.id, batch])), [batches]);
  const batchLosses = useMemo(() => batches
    .map((batch) => ({ batch, deaths: Number(batch.deaths ?? 0), survival: percentOf(batch.alive, batch.initialCount) }))
    .sort((left, right) => right.deaths - left.deaths), [batches]);
  // When not every batch fits, room is kept for the "more" link under them.
  const [batchBoxRef, fitCount] = useItemsThatFit(fit, BATCH_ROW_HEIGHT, { reserve: MORE_LINK_HEIGHT, total: batchLosses.length });
  const batchesThatFit = fitCount === null || fitCount >= batchLosses.length ? null : fitCount;

  const recordButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate()}>
      <Plus size={16} aria-hidden="true" />
      Record deaths
    </button>
  );
  const canRecord = canEdit && batches.length > 0;
  const topCause = causes[0];
  const weekDifference = stats.week - stats.weekBefore;
  const empty = list.isFiltering ? (
    <EmptyState icon={Skull} title="No matching records" description="Try a different search or bird type."
      action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
  ) : (
    <EmptyState icon={Skull} title="No deaths recorded"
      description={canRecord ? "Record losses as they happen to keep bird counts accurate." : "Recorded losses appear here."}
      action={canRecord && recordButton} />
  );

  return (
    <div
      ref={pageRef}
      className={`page-stack record-page mortality ${fit ? "is-fit" : ""}`.trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
      {canRecord && <PageActions>{recordButton}</PageActions>}

      {canEdit && batchesQuery.isSuccess && batches.length === 0 && (
        <Notice tone="warning">Register a batch on the <Link to="/birds">Birds page</Link> before recording mortality.</Notice>
      )}
      {(mortalityQuery.error || batchesQuery.error) && <Notice tone="error">{(mortalityQuery.error ?? batchesQuery.error).message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="headline-stats" aria-label="Mortality totals">
        <HeadlineCard
          label="Deaths, last 7 days" icon={Skull} loading={loading}
          value={formatNumber(stats.week)}
          hint={weekDifference === 0
            ? "Same as the 7 days before"
            : <>{weekDifference > 0 ? "▲" : "▼"} {formatNumber(Math.abs(weekDifference))} {weekDifference > 0 ? "more" : "fewer"} than the 7 days before</>}
        />
        <HeadlineCard
          label="Deaths this month" icon={CalendarDays} loading={loading}
          value={formatNumber(stats.month)}
          hint={`From ${formatNumber(stats.monthRecords)} ${stats.monthRecords === 1 ? "record" : "records"}`}
        />
        <HeadlineCard
          label="Mortality rate" icon={Percent} loading={loading}
          value={`${stats.rate}%`}
          hint="Of all birds registered"
        />
        <HeadlineCard
          label="Most common cause" icon={Stethoscope} loading={loading} textValue
          value={topCause ? topCause.label : "None yet"}
          hint={topCause ? `${formatNumber(topCause.value)} ${topCause.value === 1 ? "death" : "deaths"} · ${percentOf(topCause.value, totalDeaths)}% of all` : "No deaths recorded"}
        />
      </section>

      <div className="record-layout">
        <Card flush className="record-list" aria-label="Mortality records">
          <header className="record-list-head">
            <h2 className="card-title">
              <CardHeading icon={Skull} note={!loading && `${formatNumber(list.filtered.length)} ${list.filtered.length === 1 ? "record" : "records"}`}>Mortality records</CardHeading>
            </h2>
          </header>
          <ListToolbar
            list={list}
            searchLabel="Search mortality records"
            filterLabel="Bird type"
            allLabel="All bird types"
            filterOptions={BIRD_TYPES.map((type) => ({ value: type, label: type }))}
          />
          <div ref={areaRef} className="record-table">
            <Table
              caption="Mortality records"
              headers={["Date", "Batch", "Cause", "Deaths"]}
              numericColumns={[3]}
              showActions={canEdit}
              loading={loading}
              stackOnMobile
              empty={empty}
              rows={list.visible.map((record) => {
                const batch = batchById.get(record.batchId);
                const arrived = record.batchArrivalDate ?? batch?.arrivalDate;
                return {
                  key: record.id,
                  cells: [
                    <span key="date" className="two-line">
                      <strong>{longDate(record.recordedOn)}</strong>
                      <span>{record.recordedOn === date ? "Today" : weekday(record.recordedOn)}</span>
                    </span>,
                    <span key="batch" className="bird-batch" style={{ "--type-color": colorForBirdType(record.birdType) }}>
                      <span className="bird-batch-icon" aria-hidden="true"><Bird size={17} /></span>
                      <span className="bird-batch-text">
                        <strong>{record.birdType}</strong>
                        <span>Arrived {longDate(arrived)}</span>
                      </span>
                    </span>,
                    <span key="cause" className="cause-chip" style={{ "--cause-color": causeColor.get(causeKey(record.cause)) ?? OTHER_COLOR }}>
                      {record.cause}
                    </span>,
                    <span key="deaths" className="two-line">
                      <span className="death-pill">{formatNumber(record.deaths)}</span>
                      {batch?.initialCount ? <span>{percentOf(record.deaths, batch.initialCount)}% of batch</span> : null}
                    </span>,
                  ],
                  actions: (
                    <RowActions
                      label={`mortality record for ${longDate(record.recordedOn)}`}
                      onEdit={() => editor.openEdit(record.id, {
                        batchId: record.batchId,
                        batchLabel: batchLabel(record),
                        recordedOn: record.recordedOn,
                        deaths: String(record.deaths),
                        cause: record.cause,
                      })}
                      onDelete={() => editor.removeRecord(record.id)}
                      confirmTitle="Delete this mortality record?"
                      confirmMessage={`The ${formatNumber(record.deaths)} ${record.deaths === 1 ? "bird" : "birds"} will be counted as alive again in ${batchLabel(record)}.`}
                    />
                  ),
                };
              })}
            />
          </div>
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Mortality record pages" />}
        </Card>

        <div className="record-aside">
          <Card title={<CardHeading icon={PieChart}>Deaths by cause</CardHeading>} description="All recorded losses.">
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true">
                <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
              </div>
            ) : causes.length ? (
              <DonutChart segments={causeSegments} formatValue={formatNumber} centerLabel="Deaths" caption="Deaths by cause" shareInLegend />
            ) : (
              <p className="card-empty-text">No deaths recorded yet.</p>
            )}
          </Card>

          <Card title={<CardHeading icon={Layers}>Losses by batch</CardHeading>} description="Deaths and survival in each batch.">
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true"><span className="loading-skeleton" /><span className="loading-skeleton" /></div>
            ) : batchLosses.length ? (
              <div ref={batchBoxRef} className="upcoming-box">
                <ul className="batch-week-list">
                  {batchLosses.slice(0, batchesThatFit ?? batchLosses.length).map(({ batch, deaths, survival }) => (
                    <li key={batch.id} className={`batch-week is-${survivalTone(survival)}`}>
                      <span className="batch-week-text">
                        <strong>{batchLabel(batch)}</strong>
                        <span>{formatNumber(deaths)} {deaths === 1 ? "death" : "deaths"} · {formatNumber(batch.alive)} alive</span>
                      </span>
                      <span className="batch-week-rate">
                        <strong>{survival}%<span className="visually-hidden"> survival</span></strong>
                        <span className="survival-cell-bar" aria-hidden="true"><i style={{ width: `${Math.min(survival, 100)}%` }} /></span>
                      </span>
                    </li>
                  ))}
                </ul>
                {batchesThatFit !== null && batchLosses.length > batchesThatFit && (
                  <Link className="more-link" to="/birds">+{formatNumber(batchLosses.length - batchesThatFit)} more on the Birds page</Link>
                )}
              </div>
            ) : (
              <p className="card-empty-text">No batches yet.</p>
            )}
          </Card>
        </div>
      </div>

      <Dialog
        open={editor.isOpen}
        title={editor.isEditing ? "Edit mortality record" : "Record deaths"}
        description={editor.isEditing ? "Correct this record." : "Record birds that died, against their batch."}
        onClose={editor.close}
        dismissible={!editor.isSaving}
      >
        <MortalityForm editor={editor} batches={batches} knownCauses={causes.map((cause) => cause.label)} />
      </Dialog>
    </div>
  );
}
