// Eggs: today's and this week's production, the daily records (search,
// filter by batch, pages) and the last seven days at a glance.
// Records are added and edited in a dialog. Same layout as the Birds page.
import { Bird, CalendarDays, Egg, Percent, Plus } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import BarChart from "../../components/charts/BarChart.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ListToolbar from "../../components/ListToolbar.jsx";
import Notice from "../../components/Notice.jsx";
import Pagination from "../../components/Pagination.jsx";
import RowActions from "../../components/RowActions.jsx";
import StatCard from "../../components/StatCard.jsx";
import Table from "../../components/Table.jsx";
import { useListControls } from "../../hooks/useListControls.js";
import { useRecordDialog } from "../../hooks/useRecordDialog.js";
import PageActions from "../../layout/PageActions.jsx";
import { batchLabel, formatNumber, longDate, percentOf, shiftDate, today } from "../../lib/format.js";
import BatchCell from "../birds/BatchCell.jsx";
import { useBatches } from "../birds/useBatches.js";
import EggForm from "./EggForm.jsx";
import { useEggMutations, useEggRecords } from "./useEggRecords.js";

const EGGS_PER_TRAY = 30;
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
    matches: (record, query, batchId) => (!batchId || record.batchId === batchId)
      && (!query || [longDate(record.recordedOn), record.recordedOn, recordBatchLabel(record), record.eggs]
        .some((value) => String(value).toLowerCase().includes(query))),
  });

  const stats = useMemo(() => {
    const todayTotals = sumSince(records.filter((record) => record.recordedOn === date), date);
    const week = sumSince(records.filter((record) => record.recordedOn <= date), shiftDate(date, -6));
    const layersAlive = layerBatches.reduce((sum, batch) => sum + Number(batch.alive || 0), 0);
    return { todayTotals, week, layersAlive };
  }, [records, layerBatches, date]);

  // One bar per day for the last seven days, so a missed day stands out.
  const lastSevenDays = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const day = shiftDate(date, index - 6);
    const dayRecords = records.filter((record) => record.recordedOn === day);
    const eggs = dayRecords.reduce((sum, record) => sum + Number(record.eggs || 0), 0);
    const layers = dayRecords.reduce((sum, record) => sum + Number(record.layersAliveOnDate || 0), 0);
    const [year, month, dayOfMonth] = day.split("-").map(Number);
    return {
      label: new Date(year, month - 1, dayOfMonth).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }),
      value: eggs,
      displayValue: dayRecords.length ? formatNumber(eggs) : "Not recorded",
      status: dayRecords.length ? "good" : "warning",
      detail: dayRecords.length ? `${percentOf(eggs, layers)}% laying rate` : undefined,
    };
  }), [records, date]);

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
  const { todayTotals, week } = stats;

  return (
    <div className="page-stack">
      {canRecord && <PageActions>{recordButton}</PageActions>}

      {canEdit && batchesQuery.isSuccess && layerBatches.length === 0 && (
        <Notice tone="warning">Register a Layers batch on the <Link to="/birds">Birds page</Link> before recording eggs.</Notice>
      )}
      {(eggsQuery.error || batchesQuery.error) && <Notice tone="error">{(eggsQuery.error ?? batchesQuery.error).message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="stat-grid" aria-label="Egg production totals">
        <StatCard
          label="Eggs today" icon={Egg} tone="warning" loading={loading}
          value={todayTotals.count ? formatNumber(todayTotals.eggs) : "–"}
          hint={todayTotals.count ? `${percentOf(todayTotals.eggs, todayTotals.layers)}% laying rate` : "Not recorded yet today"}
        />
        <StatCard
          label="Last 7 days" icon={CalendarDays} tone="brand" loading={loading}
          value={formatNumber(week.eggs)}
          hint={`About ${formatNumber(Math.floor(week.eggs / EGGS_PER_TRAY))} trays of ${EGGS_PER_TRAY}`}
        />
        <StatCard
          label="Laying rate, 7 days" icon={Percent} tone="success" loading={loading}
          value={week.count ? `${percentOf(week.eggs, week.layers)}%` : "–"}
          hint="Eggs per layer alive on each day"
        />
        <StatCard
          label="Layers alive" icon={Bird} loading={loading}
          value={formatNumber(stats.layersAlive)}
          hint={`In ${formatNumber(layerBatches.length)} layer ${layerBatches.length === 1 ? "batch" : "batches"}`}
        />
      </section>

      <div className="split-layout">
        <Card flush aria-label="Egg records">
          <ListToolbar
            list={list}
            searchLabel="Search egg records"
            filterLabel="Batch"
            allLabel="All batches"
            filterOptions={batchOptions.length > 1 ? batchOptions : undefined}
          />
          <Table
            caption="Egg records"
            headers={["Date", "Batch", "Eggs", "Layers that day", "Laying rate"]}
            numericColumns={[2, 3, 4]}
            showActions={canEdit}
            loading={loading}
            stackOnMobile
            empty={list.isFiltering ? (
              <EmptyState icon={Egg} title="No matching records" description="Try a different search or batch."
                action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
            ) : (
              <EmptyState icon={Egg} title="No eggs recorded yet"
                description={canRecord ? "Record each day's collection to track production." : "Daily egg collections appear here once they are recorded."}
                action={canRecord && recordButton} />
            )}
            rows={list.visible.map((record) => ({
              key: record.id,
              cells: [
                longDate(record.recordedOn),
                <BatchCell key="batch" batch={{ birdType: "Layers", batchArrivalDate: record.batchArrivalDate }} />,
                <strong key="eggs" className="cell-strong">{formatNumber(record.eggs)}</strong>,
                formatNumber(record.layersAliveOnDate),
                `${record.productionPercent}%`,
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
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Egg record pages" />}
        </Card>

        <Card title="Last 7 days" description="Eggs collected each day.">
          {loading ? (
            <div className="skeleton-stack" aria-hidden="true">
              <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
            </div>
          ) : (
            <BarChart bars={lastSevenDays} />
          )}
        </Card>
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
