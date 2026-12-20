// Birds: headline totals, the batch list (search, filter, pages) and a
// breakdown by type. Batches are added and edited in a dialog.
// This page is the reference layout for the other record pages.
import { Bird, Egg, HeartPulse, Plus, Skull } from "lucide-react";
import { useMemo } from "react";
import { BIRD_TYPES } from "@shared/permissions.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import Badge from "../../components/Badge.jsx";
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
import { formatNumber, longDate, percentOf, shortDate, today } from "../../lib/format.js";
import BatchForm from "./BatchForm.jsx";
import { colorForBirdType } from "./birdTypes.js";
import { useBatchMutations, useBatches } from "./useBatches.js";

const deathsIn = (batch) => Number(batch.deaths ?? Math.max(0, Number(batch.initialCount || 0) - Number(batch.alive || 0)));

function validate(values) {
  const count = Number(values.initialCount);
  const age = Number(values.ageAtArrivalWeeks);
  return {
    initialCount: (!values.initialCount || count < 1 || !Number.isInteger(count)) && "Enter a whole number of at least 1 bird.",
    arrivalDate: (!values.arrivalDate || values.arrivalDate > today()) && "Choose today or an earlier date.",
    ageAtArrivalWeeks: (values.ageAtArrivalWeeks === "" || age < 0 || !Number.isInteger(age)) && "Enter a whole number of weeks, starting at 0.",
  };
}

export default function BirdsPage() {
  const canEdit = useAuth().canWrite("birds");
  const batchesQuery = useBatches();
  const batches = useMemo(() => batchesQuery.data ?? [], [batchesQuery.data]);
  const loading = batchesQuery.isLoading;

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
    matches: (batch, query, type) => (!type || batch.birdType === type)
      && (!query || [batch.birdType, batch.arrivalDate, longDate(batch.arrivalDate), batch.initialCount, batch.alive, `${batch.ageWeeks} weeks`]
        .some((value) => String(value).toLowerCase().includes(query))),
  });

  const totals = useMemo(() => batches.reduce((sum, batch) => {
    sum.registered += Number(batch.initialCount || 0);
    sum.alive += Number(batch.alive || 0);
    sum.deaths += deathsIn(batch);
    if (batch.birdType === "Layers") sum.layers += Number(batch.alive || 0);
    return sum;
  }, { registered: 0, alive: 0, deaths: 0, layers: 0 }), [batches]);

  const aliveByType = useMemo(() => BIRD_TYPES.map((type) => {
    const alive = batches.filter((batch) => batch.birdType === type).reduce((sum, batch) => sum + Number(batch.alive || 0), 0);
    return { label: type, value: alive, displayValue: formatNumber(alive), detail: `${percentOf(alive, totals.alive)}% of live birds`, color: colorForBirdType(type) };
  }), [batches, totals.alive]);

  const recordButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate()}>
      <Plus size={16} aria-hidden="true" />
      Record new birds
    </button>
  );

  return (
    <div className="page-stack">
      {canEdit && <PageActions>{recordButton}</PageActions>}

      {batchesQuery.error && <Notice tone="error">{batchesQuery.error.message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="stat-grid" aria-label="Bird totals">
        <StatCard label="Birds registered" value={formatNumber(totals.registered)} hint={`Across ${formatNumber(batches.length)} ${batches.length === 1 ? "batch" : "batches"}`} icon={Bird} tone="brand" loading={loading} />
        <StatCard label="Alive now" value={formatNumber(totals.alive)} hint={`${percentOf(totals.alive, totals.registered)}% survival`} icon={HeartPulse} tone="success" loading={loading} />
        <StatCard label="Deaths recorded" value={formatNumber(totals.deaths)} hint={`${percentOf(totals.deaths, totals.registered)}% of registered birds`} icon={Skull} tone="danger" loading={loading} />
        <StatCard label="Layers alive" value={formatNumber(totals.layers)} hint="Counted for egg production" icon={Egg} tone="warning" loading={loading} />
      </section>

      <div className="split-layout">
        <Card flush aria-label="Bird batches">
          <ListToolbar
            list={list}
            searchLabel="Search batches"
            filterLabel="Bird type"
            allLabel="All bird types"
            filterOptions={BIRD_TYPES.map((type) => ({ value: type, label: type }))}
          />
          <Table
            caption="Bird batches"
            headers={["Batch", "Arrived", "Age", "Registered", "Alive", "Deaths"]}
            numericColumns={[3, 4, 5]}
            showActions={canEdit}
            loading={loading}
            stackOnMobile
            empty={list.isFiltering ? (
              <EmptyState icon={Bird} title="No matching batches" description="Try a different search or bird type."
                action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
            ) : (
              <EmptyState icon={Bird} title="No batches yet"
                description={canEdit ? "Record your first arrival to start tracking your flock." : "Batches appear here once they are registered."}
                action={canEdit && recordButton} />
            )}
            rows={list.visible.map((batch) => ({
              key: batch.id,
              cells: [
                <Badge key="type" dot={colorForBirdType(batch.birdType)}>{batch.birdType}</Badge>,
                longDate(batch.arrivalDate),
                `${formatNumber(batch.ageWeeks)} ${batch.ageWeeks === 1 ? "week" : "weeks"}`,
                formatNumber(batch.initialCount),
                <strong key="alive" className="cell-strong">{formatNumber(batch.alive)}</strong>,
                deathsIn(batch) > 0 ? <span key="deaths" className="cell-danger">{formatNumber(deathsIn(batch))}</span> : <span key="deaths" className="cell-muted">0</span>,
              ],
              actions: (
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
              ),
            }))}
          />
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Bird batch pages" />}
        </Card>

        <Card title="Live birds by type" description="Share of the birds alive today.">
          {loading ? (
            <div className="skeleton-stack" aria-hidden="true">
              <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
            </div>
          ) : totals.alive > 0 ? (
            <BarChart bars={aliveByType} maxValue={totals.alive} />
          ) : (
            <p className="card-empty-text">No live birds recorded yet.</p>
          )}
        </Card>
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
