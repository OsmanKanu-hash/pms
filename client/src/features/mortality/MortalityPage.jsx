// Mortality: recent losses and the overall rate, the records (search, filter
// by bird type, pages) and the main causes. Records are added and edited in a
// dialog. Same layout as the Birds page.
import { CalendarDays, Percent, Plus, Skull, Stethoscope } from "lucide-react";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { BIRD_TYPES } from "@shared/permissions.js";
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
import MortalityForm from "./MortalityForm.jsx";
import { useMortality, useMortalityMutations } from "./useMortality.js";

const TOP_CAUSES = 6;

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

  const editor = useRecordDialog({
    mutations: useMortalityMutations(),
    createEmpty: () => ({ batchId: "", recordedOn: today(), deaths: "", cause: "" }),
    validate,
    toPayload: (values) => ({ batchId: values.batchId, recordedOn: values.recordedOn, deaths: Number(values.deaths), cause: values.cause.trim() }),
    messages: { created: "Deaths recorded.", updated: "Mortality record saved.", removed: "Mortality record deleted." },
  });

  const list = useListControls(records, {
    matches: (record, query, type) => (!type || record.birdType === type)
      && (!query || [longDate(record.recordedOn), record.recordedOn, batchLabel(record), record.cause, record.deaths]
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

  const recordButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate()}>
      <Plus size={16} aria-hidden="true" />
      Record deaths
    </button>
  );
  const canRecord = canEdit && batches.length > 0;
  const topCause = causes[0];

  return (
    <div className="page-stack">
      {canRecord && <PageActions>{recordButton}</PageActions>}

      {canEdit && batchesQuery.isSuccess && batches.length === 0 && (
        <Notice tone="warning">Register a batch on the <Link to="/birds">Birds page</Link> before recording mortality.</Notice>
      )}
      {(mortalityQuery.error || batchesQuery.error) && <Notice tone="error">{(mortalityQuery.error ?? batchesQuery.error).message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="stat-grid" aria-label="Mortality totals">
        <StatCard
          label="Deaths, last 7 days" icon={Skull} tone="danger" loading={loading}
          value={formatNumber(stats.week)}
          hint={`${formatNumber(stats.weekBefore)} in the 7 days before`}
        />
        <StatCard
          label="Deaths this month" icon={CalendarDays} tone="brand" loading={loading}
          value={formatNumber(stats.month)}
          hint={`From ${formatNumber(stats.monthRecords)} ${stats.monthRecords === 1 ? "record" : "records"}`}
        />
        <StatCard
          label="Mortality rate" icon={Percent} tone="warning" loading={loading}
          value={`${stats.rate}%`}
          hint="Of all birds registered"
        />
        <StatCard
          label="Most common cause" icon={Stethoscope} loading={loading} textValue
          value={topCause ? topCause.label : "–"}
          hint={topCause ? `${formatNumber(topCause.value)} ${topCause.value === 1 ? "death" : "deaths"} in total` : "No deaths recorded"}
        />
      </section>

      <div className="split-layout">
        <Card flush aria-label="Mortality records">
          <ListToolbar
            list={list}
            searchLabel="Search mortality records"
            filterLabel="Bird type"
            allLabel="All bird types"
            filterOptions={BIRD_TYPES.map((type) => ({ value: type, label: type }))}
          />
          <Table
            caption="Mortality records"
            headers={["Date", "Batch", "Cause", "Deaths"]}
            numericColumns={[3]}
            showActions={canEdit}
            loading={loading}
            stackOnMobile
            empty={list.isFiltering ? (
              <EmptyState icon={Skull} title="No matching records" description="Try a different search or bird type."
                action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
            ) : (
              <EmptyState icon={Skull} title="No deaths recorded"
                description={canRecord ? "Record losses as they happen to keep bird counts accurate." : "Recorded losses appear here."}
                action={canRecord && recordButton} />
            )}
            rows={list.visible.map((record) => ({
              key: record.id,
              cells: [
                longDate(record.recordedOn),
                <BatchCell key="batch" batch={record} />,
                record.cause,
                <span key="deaths" className="cell-danger">{formatNumber(record.deaths)}</span>,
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
            }))}
          />
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Mortality record pages" />}
        </Card>

        <Card title="Deaths by cause" description="All recorded losses.">
          {loading ? (
            <div className="skeleton-stack" aria-hidden="true">
              <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
            </div>
          ) : causes.length ? (
            <BarChart
              tone="danger"
              bars={causes.slice(0, TOP_CAUSES).map((cause) => ({ ...cause, displayValue: formatNumber(cause.value) }))}
            />
          ) : (
            <p className="card-empty-text">No deaths recorded yet.</p>
          )}
        </Card>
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
