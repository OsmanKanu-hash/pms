// Eggs: today's and this week's production, the daily records (search,
// filter by batch, pages), the last seven days as columns and each batch's
// week. Records are added and edited in a dialog. Same layout as the Birds
// page: on a large enough window it fills the window, and the table shows the
// records that fit and pages through the rest, so nothing scrolls.
import { BarChart3, Bird, CalendarDays, Egg, Layers, Percent, Plus } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import ColumnChart from "../../components/charts/ColumnChart.jsx";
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
import EggForm from "./EggForm.jsx";
import { useEggMutations, useEggRecords } from "./useEggRecords.js";

const EGGS_PER_TRAY = 30;
const DEFAULT_PAGE_SIZE = 10;
const BATCH_ROW_HEIGHT = 58; // a row in "Batches this week" and the gap after it

// Laying rate: 80% and over is good, 70% and over fair, under 70% low.
const rateTone = (rate) => (rate >= 80 ? "good" : rate >= 70 ? "fair" : "low");

const asDate = (dateKey) => { const [year, month, day] = dateKey.split("-").map(Number); return new Date(year, month - 1, day); };
const weekday = (dateKey) => asDate(dateKey).toLocaleDateString(undefined, { weekday: "long" });
const trays = (eggs) => `${formatNumber(Math.floor(eggs / EGGS_PER_TRAY))} ${Math.floor(eggs / EGGS_PER_TRAY) === 1 ? "tray" : "trays"}`;
const recordBatchLabel = (record) => batchLabel({ birdType: "Layers", arrivalDate: record.batchArrivalDate });

function validate(values) {
  const eggs = Number(values.eggs);
  return {
    batchId: !values.batchId && "Choose the layer batch these eggs came from.",
    recordedOn: (!values.recordedOn || values.recordedOn > today()) && "Choose today or an earlier date.",
    eggs: (values.eggs === "" || eggs < 0 || !Number.isInteger(eggs)) && "Enter a whole number of eggs, 0 or more.",
  };
}

// Totals for the records on or after `from`.
function sumSince(records, from) {
  return records.filter((record) => record.recordedOn >= from).reduce((sum, record) => {
    sum.eggs += Number(record.eggs || 0);
    sum.layers += Number(record.layersAliveOnDate || 0);
    sum.count += 1;
    return sum;
  }, { eggs: 0, layers: 0, count: 0 });
}

export default function EggsPage() {
  const canEdit = useAuth().canWrite("eggs");
  const batchesQuery = useBatches();
  const eggsQuery = useEggRecords();
  const records = useMemo(() => eggsQuery.data ?? [], [eggsQuery.data]);
  const layerBatches = useMemo(() => (batchesQuery.data ?? []).filter((batch) => batch.birdType === "Layers"), [batchesQuery.data]);
  const loading = eggsQuery.isLoading || batchesQuery.isLoading;
  const date = today();
  const [pageRef, areaRef, fit, rowsThatFit] = useFitToWindow(loading);

  const editor = useRecordDialog({
    mutations: useEggMutations(),
    createEmpty: () => ({ batchId: "", recordedOn: today(), eggs: "" }),
    validate,
    toPayload: (values) => ({ batchId: values.batchId, recordedOn: values.recordedOn, eggs: Number(values.eggs) }),
    messages: { created: "Eggs recorded.", updated: "Egg record saved.", removed: "Egg record deleted." },
  });
  // With a single layer batch there is nothing to choose, so it is preselected.
  const openCreate = () => editor.openCreate(layerBatches.length === 1 ? { batchId: layerBatches[0].id } : undefined);

  const list = useListControls(records, {
    pageSize: rowsThatFit ?? DEFAULT_PAGE_SIZE,
    matches: (record, query, batchId) => (!batchId || record.batchId === batchId)
      && (!query || [longDate(record.recordedOn), record.recordedOn, weekday(record.recordedOn), recordBatchLabel(record), record.eggs]
        .some((value) => String(value).toLowerCase().includes(query))),
  });

  const stats = useMemo(() => {
    const todayTotals = sumSince(records.filter((record) => record.recordedOn === date), date);
    const week = sumSince(records.filter((record) => record.recordedOn <= date), shiftDate(date, -6));
    const weekBefore = sumSince(records.filter((record) => record.recordedOn < shiftDate(date, -6)), shiftDate(date, -13));
    const layersAlive = layerBatches.reduce((sum, batch) => sum + Number(batch.alive || 0), 0);
    return { todayTotals, week, weekBefore, layersAlive };
  }, [records, layerBatches, date]);

  // One column per day for the last seven days; a day with no record is marked, so it stands out.
  const lastSevenDays = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const day = shiftDate(date, index - 6);
    const dayRecords = records.filter((record) => record.recordedOn === day);
    const when = asDate(day);
    return {
      label: when.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
      axisLabel: index === 6 ? "Today" : when.toLocaleDateString(undefined, { weekday: "short" }),
      shortLabel: when.toLocaleDateString(undefined, { weekday: "narrow" }),
      value: dayRecords.length ? dayRecords.reduce((sum, record) => sum + Number(record.eggs || 0), 0) : null,
      highlight: index === 6,
    };
  }), [records, date]);
  const missedDays = lastSevenDays.filter((day) => day.value === null).length;

  // Each layer batch's last seven days: eggs and laying rate, best first.
  const batchWeeks = useMemo(() => layerBatches.map((batch) => {
    const totals = sumSince(records.filter((record) => record.batchId === batch.id && record.recordedOn <= date), shiftDate(date, -6));
    return { batch, eggs: totals.eggs, rate: percentOf(totals.eggs, totals.layers), days: totals.count };
  }).sort((x, y) => y.eggs - x.eggs), [layerBatches, records, date]);
  const [batchBoxRef, batchesThatFit] = useItemsThatFit(fit, BATCH_ROW_HEIGHT);

  const batchOptions = useMemo(() => {
    const seen = new Map();
    records.forEach((record) => { if (!seen.has(record.batchId)) seen.set(record.batchId, recordBatchLabel(record)); });
    return [...seen].map(([value, label]) => ({ value, label }));
  }, [records]);

  const recordButton = (
    <button className="primary-button" type="button" onClick={openCreate}>
      <Plus size={16} aria-hidden="true" />
      Record eggs
    </button>
  );
  const canRecord = canEdit && layerBatches.length > 0;
  const { todayTotals, week, weekBefore } = stats;
  const weekChange = weekBefore.eggs ? Math.round(((week.eggs - weekBefore.eggs) / weekBefore.eggs) * 1000) / 10 : null;
  const empty = list.isFiltering ? (
    <EmptyState icon={Egg} title="No matching records" description="Try a different search or batch."
      action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
  ) : (
    <EmptyState icon={Egg} title="No eggs recorded yet"
      description={canRecord ? "Record each day's collection to track production." : "Daily egg collections appear here once they are recorded."}
      action={canRecord && recordButton} />
  );

  return (
    <div
      ref={pageRef}
      className={`page-stack record-page eggs ${fit ? "is-fit" : ""}`.trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
      {canRecord && <PageActions>{recordButton}</PageActions>}

      {canEdit && batchesQuery.isSuccess && layerBatches.length === 0 && (
        <Notice tone="warning">Register a Layers batch on the <Link to="/birds">Birds page</Link> before recording eggs.</Notice>
      )}
      {(eggsQuery.error || batchesQuery.error) && <Notice tone="error">{(eggsQuery.error ?? batchesQuery.error).message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="headline-stats" aria-label="Egg production totals">
        <HeadlineCard
          label="Eggs today" icon={Egg} loading={loading}
          value={todayTotals.count ? formatNumber(todayTotals.eggs) : "Not recorded"} textValue={!todayTotals.count}
          hint={todayTotals.count ? `${percentOf(todayTotals.eggs, todayTotals.layers)}% laying rate · ${trays(todayTotals.eggs)}` : "Record today's collection"}
        />
        <HeadlineCard
          label="Last 7 days" icon={CalendarDays} loading={loading}
          value={formatNumber(week.eggs)}
          hint={weekChange === null
            ? `About ${trays(week.eggs)} of ${EGGS_PER_TRAY}`
            : <>{weekChange > 0 ? "▲" : weekChange < 0 ? "▼" : "●"} {Math.abs(weekChange)}% vs the week before<span className="visually-hidden">{weekChange > 0 ? " (up)" : weekChange < 0 ? " (down)" : ""}</span></>}
        />
        <HeadlineCard
          label="Laying rate, 7 days" icon={Percent} loading={loading}
          value={week.count ? `${percentOf(week.eggs, week.layers)}%` : "–"}
          hint="Eggs per layer alive each day"
        />
        <HeadlineCard
          label="Layers alive" icon={Bird} loading={loading}
          value={formatNumber(stats.layersAlive)}
          hint={`In ${formatNumber(layerBatches.length)} layer ${layerBatches.length === 1 ? "batch" : "batches"}`}
        />
      </section>

      <div className="record-layout">
        <Card flush className="record-list" aria-label="Egg records">
          <header className="record-list-head">
            <h2 className="card-title">
              <CardHeading icon={Egg} note={!loading && `${formatNumber(list.filtered.length)} ${list.filtered.length === 1 ? "record" : "records"}`}>Daily collections</CardHeading>
            </h2>
            <p className="tone-legend" data-label="Laying rate" aria-hidden="true">
              <span className="is-good">80%+</span><span className="is-fair">70–80%</span><span className="is-low">Under 70%</span>
            </p>
          </header>
          <ListToolbar
            list={list}
            searchLabel="Search egg records"
            filterLabel="Batch"
            allLabel="All batches"
            filterOptions={batchOptions.length > 1 ? batchOptions : undefined}
          />
          <div ref={areaRef} className="record-table">
            <Table
              caption="Egg records"
              headers={["Date", "Batch", "Eggs", "Layers that day", "Laying rate"]}
              numericColumns={[2, 3, 4]}
              showActions={canEdit}
              loading={loading}
              stackOnMobile
              empty={empty}
              rows={list.visible.map((record) => ({
                key: record.id,
                cells: [
                  <span key="date" className="two-line">
                    <strong>{longDate(record.recordedOn)}</strong>
                    <span>{record.recordedOn === date ? "Today" : weekday(record.recordedOn)}</span>
                  </span>,
                  <span key="batch" className="bird-batch" style={{ "--type-color": colorForBirdType("Layers") }}>
                    <span className="bird-batch-icon" aria-hidden="true"><Bird size={17} /></span>
                    <span className="bird-batch-text">
                      <strong>Layers</strong>
                      <span>Arrived {longDate(record.batchArrivalDate)}</span>
                    </span>
                  </span>,
                  <span key="eggs" className="two-line">
                    <strong className="alive-figure">{formatNumber(record.eggs)}</strong>
                    <span>{trays(record.eggs)}</span>
                  </span>,
                  formatNumber(record.layersAliveOnDate),
                  <span key="rate" className={`survival-cell is-${rateTone(record.productionPercent)}`}>
                    <span className="survival-cell-bar" aria-hidden="true"><i style={{ width: `${Math.min(record.productionPercent, 100)}%` }} /></span>
                    <strong>{record.productionPercent}%</strong>
                  </span>,
                ],
                actions: (
                  <RowActions
                    label={`egg record for ${longDate(record.recordedOn)}`}
                    onEdit={() => editor.openEdit(record.id, {
                      batchId: record.batchId,
                      batchLabel: recordBatchLabel(record),
                      recordedOn: record.recordedOn,
                      eggs: String(record.eggs),
                    })}
                    onDelete={() => editor.removeRecord(record.id)}
                    confirmTitle="Delete this egg record?"
                    confirmMessage={`${formatNumber(record.eggs)} eggs collected on ${longDate(record.recordedOn)} will be removed from production figures.`}
                  />
                ),
              }))}
            />
          </div>
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Egg record pages" />}
        </Card>

        <div className="record-aside">
          <Card
            className="eggs-week-card"
            title={<CardHeading icon={BarChart3}>Last 7 days</CardHeading>}
            description={<>Eggs collected each day{!loading && missedDays > 0 && <span className="missed-note">{missedDays} {missedDays === 1 ? "day" : "days"} not recorded</span>}</>}
          >
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true">
                <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
              </div>
            ) : (
              <ColumnChart data={lastSevenDays} formatValue={formatNumber} caption="Eggs collected in the last 7 days" valueLabel="Eggs" />
            )}
          </Card>

          <Card title={<CardHeading icon={Layers}>Batches this week</CardHeading>} description="Eggs and laying rate, last 7 days.">
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true"><span className="loading-skeleton" /><span className="loading-skeleton" /></div>
            ) : batchWeeks.length ? (
              <div ref={batchBoxRef} className="upcoming-box">
                <ul className="batch-week-list">
                  {batchWeeks.slice(0, batchesThatFit ?? batchWeeks.length).map(({ batch, eggs, rate, days }) => (
                    <li key={batch.id} className={`batch-week is-${rateTone(rate)}`}>
                      <span className="batch-week-text">
                        <strong>{batchLabel(batch)}</strong>
                        <span>{formatNumber(eggs)} eggs · {days} of 7 days recorded</span>
                      </span>
                      <span className="batch-week-rate">
                        <strong>{days ? `${rate}%` : "–"}</strong>
                        <span className="survival-cell-bar" aria-hidden="true"><i style={{ width: `${Math.min(rate, 100)}%` }} /></span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="card-empty-text">No layer batches yet.</p>
            )}
          </Card>
        </div>
      </div>

      <Dialog
        open={editor.isOpen}
        title={editor.isEditing ? "Edit egg record" : "Record eggs"}
        description={editor.isEditing ? "Correct this day's collection." : "Enter one day's collection for a layer batch."}
        onClose={editor.close}
        dismissible={!editor.isSaving}
      >
        <EggForm editor={editor} layerBatches={layerBatches} />
      </Dialog>
    </div>
  );
}
