// The income and expenditure pages are the same screen with a different
// `kind`: period totals, the records (search, filter by period, pages) and a
// breakdown by type. Records are added and edited in a dialog.
// Same layout as the Birds page.
import { CalendarDays, CalendarRange, Plus, Tag, Wallet } from "lucide-react";
import { useMemo } from "react";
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
import { formatAmount, formatLeones, formatNumber, longDate, today } from "../../lib/format.js";
import TransactionForm from "./TransactionForm.jsx";
import { useTransactionMutations, useTransactions } from "./useTransactions.js";

const MAX_AMOUNT = 999_999_999_999;
const TOP_TYPES = 6;

// The first and last day ("YYYY-MM-DD") of each period the list can be filtered to.
function periodRanges(date) {
  const [year, month] = date.split("-").map(Number);
  const lastMonth = new Date(year, month - 2, 1);
  const lastMonthKey = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, "0")}`;
  return {
    month: { label: "This month", from: `${date.slice(0, 7)}-01`, to: date },
    "last-month": { label: "Last month", from: `${lastMonthKey}-01`, to: `${lastMonthKey}-31` },
    year: { label: "This year", from: `${year}-01-01`, to: date },
  };
}

const sumAmounts = (records) => records.reduce((sum, record) => sum + Number(record.amount || 0), 0);
const inRange = (record, range) => record.recordedOn >= range.from && record.recordedOn <= range.to;

function validate(values) {
  const amount = Number(values.amount);
  return {
    category: !values.category.trim() && "Enter what this is for.",
    recordedOn: (!values.recordedOn || values.recordedOn > today()) && "Choose today or an earlier date.",
    amount: (values.amount === "" || !(amount > 0)) ? "Enter an amount greater than zero." : amount > MAX_AMOUNT && "The amount is too large.",
  };
}

// Types grouped regardless of capitals or spacing, largest total first.
function groupByType(rows) {
  const groups = new Map();
  rows.forEach((record) => {
    const key = record.category.trim().toLowerCase();
    const group = groups.get(key) ?? { label: record.category.trim(), value: 0 };
    group.value += Number(record.amount || 0);
    groups.set(key, group);
  });
  return [...groups.values()].sort((left, right) => right.value - left.value);
}

// labels: { kind, title, noun, typeLabel, placeholder, recordAction, barColor }
export default function TransactionsPage({ labels }) {
  const { kind, noun } = labels;
  const canEdit = useAuth().canWrite(kind);
  const query = useTransactions(kind);
  const records = useMemo(() => query.data ?? [], [query.data]);
  const loading = query.isLoading;
  const date = today();
  const ranges = useMemo(() => periodRanges(date), [date]);

  const editor = useRecordDialog({
    mutations: useTransactionMutations(),
    createEmpty: () => ({ recordedOn: today(), category: "", amount: "" }),
    validate,
    // The kind is set when a record is created and cannot be changed afterwards.
    toPayload: (values, isEditing) => {
      const body = { recordedOn: values.recordedOn, category: values.category.trim(), amount: Number(values.amount) };
      return isEditing ? body : { kind, ...body };
    },
    messages: { created: `${labels.title} recorded.`, updated: `${labels.title} record saved.`, removed: `${labels.title} record deleted.` },
  });

  const list = useListControls(records, {
    matches: (record, query, period) => (!period || inRange(record, ranges[period]))
      && (!query || [longDate(record.recordedOn), record.recordedOn, record.category, record.amount]
        .some((value) => String(value).toLowerCase().includes(query))),
  });

  const stats = useMemo(() => {
    const thisMonth = records.filter((record) => inRange(record, ranges.month));
    const thisYear = records.filter((record) => inRange(record, ranges.year));
    return {
      month: sumAmounts(thisMonth),
      lastMonth: sumAmounts(records.filter((record) => inRange(record, ranges["last-month"]))),
      year: sumAmounts(thisYear),
      yearCount: thisYear.length,
      all: sumAmounts(records),
    };
  }, [records, ranges]);

  const allTypes = useMemo(() => groupByType(records), [records]);
  const filteredTypes = useMemo(() => groupByType(list.filtered), [list.filtered]);
  const filteredTotal = sumAmounts(list.filtered);
  const topType = allTypes[0];

  const recordButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate()}>
      <Plus size={16} aria-hidden="true" />
      {labels.recordAction}
    </button>
  );

  return (
    <div className="page-stack">
      {canEdit && <PageActions>{recordButton}</PageActions>}

      {query.error && <Notice tone="error">{query.error.message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="stat-grid" aria-label={`${labels.title} totals`}>
        <StatCard label="This month" icon={CalendarDays} tone="brand" loading={loading} unit="Le" value={formatAmount(stats.month)} hint={`${formatLeones(stats.lastMonth)} last month`} />
        <StatCard label="This year" icon={CalendarRange} tone="info" loading={loading} unit="Le" value={formatAmount(stats.year)} hint={`From ${formatNumber(stats.yearCount)} ${stats.yearCount === 1 ? "record" : "records"}`} />
        <StatCard label="All time" icon={Wallet} loading={loading} unit="Le" value={formatAmount(stats.all)} hint={`From ${formatNumber(records.length)} ${records.length === 1 ? "record" : "records"}`} />
        <StatCard
          label={`Largest ${noun} type`} icon={Tag} tone="warning" loading={loading} textValue
          value={topType ? topType.label : "–"}
          hint={topType ? `${formatLeones(topType.value)} in total` : `No ${noun} recorded`}
        />
      </section>

      <div className="split-layout">
        <Card flush aria-label={`${labels.title} records`}>
          <ListToolbar
            list={list}
            searchLabel={`Search ${noun} records`}
            filterLabel="Period"
            allLabel="All time"
            filterOptions={Object.entries(ranges).map(([value, range]) => ({ value, label: range.label }))}
          >
            {!loading && list.filtered.length > 0 && (
              <span className="toolbar-summary">Total <strong>{formatLeones(filteredTotal)}</strong></span>
            )}
          </ListToolbar>
          <Table
            caption={`${labels.title} records`}
            headers={["Date", labels.typeLabel, "Amount"]}
            numericColumns={[2]}
            showActions={canEdit}
            loading={loading}
            stackOnMobile
            empty={list.isFiltering ? (
              <EmptyState icon={Wallet} title="No matching records" description="Try a different search or period."
                action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
            ) : (
              <EmptyState icon={Wallet} title={`No ${noun} recorded yet`}
                description={canEdit ? `Record ${noun} as it happens to keep the farm's finances up to date.` : `${labels.title} records appear here.`}
                action={canEdit && recordButton} />
            )}
            rows={list.visible.map((record) => ({
              key: record.id,
              cells: [
                longDate(record.recordedOn),
                record.category,
                <strong key="amount" className="cell-strong">{formatLeones(record.amount)}</strong>,
              ],
              actions: (
                <RowActions
                  label={`${record.category} on ${longDate(record.recordedOn)}`}
                  onEdit={() => editor.openEdit(record.id, { recordedOn: record.recordedOn, category: record.category, amount: String(record.amount) })}
                  onDelete={() => editor.removeRecord(record.id)}
                  confirmTitle={`Delete this ${noun} record?`}
                  confirmMessage={`${record.category}, ${formatLeones(record.amount)} on ${longDate(record.recordedOn)}, will be removed from the farm's totals.`}
                />
              ),
            }))}
          />
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label={`${labels.title} record pages`} />}
        </Card>

        <Card title={`By ${labels.typeLabel.toLowerCase()}`} description={list.filter ? ranges[list.filter].label : "All time"}>
          {loading ? (
            <div className="skeleton-stack" aria-hidden="true">
              <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
            </div>
          ) : filteredTypes.length ? (
            <BarChart bars={filteredTypes.slice(0, TOP_TYPES).map((type) => ({ ...type, displayValue: formatLeones(type.value), color: labels.barColor }))} />
          ) : (
            <p className="card-empty-text">Nothing recorded for this view.</p>
          )}
        </Card>
      </div>

      <Dialog
        open={editor.isOpen}
        title={editor.isEditing ? `Edit ${noun} record` : labels.recordAction}
        description={editor.isEditing ? "Correct this record." : `Add ${noun} to the farm's records.`}
        onClose={editor.close}
        dismissible={!editor.isSaving}
      >
        <TransactionForm editor={editor} labels={labels} knownTypes={allTypes.map((type) => type.label)} />
      </Dialog>
    </div>
  );
}
