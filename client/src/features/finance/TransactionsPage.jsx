// The income and expenditure pages are the same screen with a different
// `kind`: period totals, the records (search, filter by period, pages), the
// split by type and the last six months. Records are added and edited in a
// dialog. Same layout as the Birds page: on a large enough window the page
// fills it exactly, and the table shows the records that fit and pages
// through the rest.
import { CalendarDays, CalendarRange, ChartColumn, PieChart, Plus, Tag, Wallet } from "lucide-react";
import { useMemo } from "react";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import ColumnChart from "../../components/charts/ColumnChart.jsx";
import DonutChart from "../../components/charts/DonutChart.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import HeadlineCard from "../../components/HeadlineCard.jsx";
import ListToolbar from "../../components/ListToolbar.jsx";
import Notice from "../../components/Notice.jsx";
import Pagination from "../../components/Pagination.jsx";
import RowActions from "../../components/RowActions.jsx";
import Table from "../../components/Table.jsx";
import { useFitToWindow } from "../../hooks/useFitToWindow.js";
import { useListControls } from "../../hooks/useListControls.js";
import { useRecordDialog } from "../../hooks/useRecordDialog.js";
import PageActions from "../../layout/PageActions.jsx";
import { formatAmount, formatLeones, formatNumber, longDate, percentOf, today } from "../../lib/format.js";
import TransactionForm from "./TransactionForm.jsx";
import { useTransactionMutations, useTransactions } from "./useTransactions.js";

const MAX_AMOUNT = 999_999_999_999;
const DEFAULT_PAGE_SIZE = 10;
const MONTHS_SHOWN = 6;
// The largest types get a colour each, in this order; the rest share "Other".
const TYPE_COLORS = ["#2f8a57", "#f59f00", "#3b82f6", "#7c4dff"];
const OTHER_COLOR = "var(--neutral-400)";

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
const typeKey = (category) => category.trim().toLowerCase();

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
    const key = typeKey(record.category);
    const group = groups.get(key) ?? { key, label: record.category.trim(), value: 0, count: 0 };
    group.value += Number(record.amount || 0);
    group.count += 1;
    groups.set(key, group);
  });
  return [...groups.values()].sort((left, right) => right.value - left.value);
}

// Short amounts for narrow places: "9.6M", "450K" (precise: "1.79M", "31.6M").
function compactAmount(value, precise = false) {
  const amount = Number(value) || 0;
  const units = [[1e9, "B"], [1e6, "M"], [1e3, "K"]];
  const [size, suffix] = units.find(([limit]) => amount >= limit) ?? [1, ""];
  const scaled = amount / size;
  const digits = !suffix ? 0 : precise ? (scaled < 10 ? 2 : scaled < 100 ? 1 : 0) : (scaled < 10 ? 1 : 0);
  return `${scaled.toLocaleString(undefined, { maximumFractionDigits: digits })}${suffix}`;
}
const compactLeones = (value) => `Le ${compactAmount(value)}`;

// A headline amount, short with the currency smaller ("Le 31.6M"); the exact
// amount goes in the line under it.
const leValue = (amount) => <><small className="metric-card-unit is-before">Le</small>{compactAmount(amount, true)}</>;

const monthDate = (key) => new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1);
const weekday = (dateKey) => new Date(Number(dateKey.slice(0, 4)), Number(dateKey.slice(5, 7)) - 1, Number(dateKey.slice(8, 10))).toLocaleDateString(undefined, { weekday: "long" });

// The last `count` months up to the one holding `date`, oldest first: ["2026-07", …, "2026-12"].
function recentMonths(date, count) {
  const [year, month] = date.split("-").map(Number);
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(year, month - count + index, 1);
    return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}`;
  });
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
  const [pageRef, areaRef, fit, rowsThatFit] = useFitToWindow(loading);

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
    pageSize: rowsThatFit ?? DEFAULT_PAGE_SIZE,
    matches: (record, search, period) => (!period || inRange(record, ranges[period]))
      && (!search || [longDate(record.recordedOn), record.recordedOn, record.category, record.amount]
        .some((value) => String(value).toLowerCase().includes(search))),
  });

  const stats = useMemo(() => {
    const thisYear = records.filter((record) => inRange(record, ranges.year));
    return {
      month: sumAmounts(records.filter((record) => inRange(record, ranges.month))),
      lastMonth: sumAmounts(records.filter((record) => inRange(record, ranges["last-month"]))),
      year: sumAmounts(thisYear),
      yearCount: thisYear.length,
      all: sumAmounts(records),
    };
  }, [records, ranges]);

  // Colours follow the type (by its all-time rank), so a filter never repaints them.
  const allTypes = useMemo(() => groupByType(records), [records]);
  const colorOf = useMemo(() => Object.fromEntries(allTypes.map((type, index) => [type.key, TYPE_COLORS[index] ?? OTHER_COLOR])), [allTypes]);
  const filteredTypes = useMemo(() => groupByType(list.filtered), [list.filtered]);
  const filteredTotal = sumAmounts(list.filtered);
  const topType = allTypes[0];
  const periodLabel = list.filter ? ranges[list.filter].label : "All time";

  // The split by type for the filtered records: the coloured types, then "Other".
  const typeSegments = useMemo(() => {
    const named = filteredTypes.filter((type) => colorOf[type.key] !== OTHER_COLOR);
    const other = filteredTypes.filter((type) => colorOf[type.key] === OTHER_COLOR);
    const segments = named.map((type) => ({ key: type.key, label: type.label, value: type.value, color: colorOf[type.key] }));
    if (other.length) {
      segments.push({ key: "other", label: `Other types (${other.length})`, value: other.reduce((sum, type) => sum + type.value, 0), color: OTHER_COLOR });
    }
    return segments;
  }, [filteredTypes, colorOf]);

  const months = useMemo(() => recentMonths(date, MONTHS_SHOWN).map((key) => {
    const own = records.filter((record) => record.recordedOn.startsWith(key));
    const day = monthDate(key);
    const current = key === date.slice(0, 7);
    return {
      label: day.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
      axisLabel: day.toLocaleDateString(undefined, { month: "short" }),
      shortLabel: day.toLocaleDateString(undefined, { month: "narrow" }),
      value: own.length ? sumAmounts(own) : null,
      highlight: current,
    };
  }), [records, date]);
  const monthsMissing = months.filter((month) => month.value === null).length;

  const recordButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate()}>
      <Plus size={16} aria-hidden="true" />
      {labels.recordAction}
    </button>
  );

  const empty = list.isFiltering ? (
    <EmptyState icon={Wallet} title="No matching records" description="Try a different search or period."
      action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
  ) : (
    <EmptyState icon={Wallet} title={`No ${noun} recorded yet`}
      description={canEdit ? `Record ${noun} as it happens to keep the farm's finances up to date.` : `${labels.title} records appear here.`}
      action={canEdit && recordButton} />
  );

  return (
    <div
      ref={pageRef}
      className={`page-stack record-page finance is-${kind} ${fit ? "is-fit" : ""}`.trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
      {canEdit && <PageActions>{recordButton}</PageActions>}

      {query.error && <Notice tone="error">{query.error.message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="headline-stats" aria-label={`${labels.title} totals`}>
        <HeadlineCard label="This month" icon={CalendarDays} loading={loading} value={leValue(stats.month)} hint={`${formatLeones(stats.month)} · ${compactLeones(stats.lastMonth)} last month`} />
        <HeadlineCard label="This year" icon={CalendarRange} loading={loading} value={leValue(stats.year)} hint={`${formatLeones(stats.year)} · ${formatNumber(stats.yearCount)} ${stats.yearCount === 1 ? "record" : "records"}`} />
        <HeadlineCard label="All time" icon={Wallet} loading={loading} value={leValue(stats.all)} hint={`${formatLeones(stats.all)} · ${formatNumber(records.length)} ${records.length === 1 ? "record" : "records"}`} />
        <HeadlineCard
          label={`Top ${noun} type`} icon={Tag} loading={loading} textValue
          value={topType ? topType.label : "None yet"}
          hint={topType ? `${compactLeones(topType.value)} · ${percentOf(topType.value, stats.all)}% of all ${noun}` : `No ${noun} recorded`}
        />
      </section>

      <div className="record-layout">
        <Card flush className="record-list" aria-label={`${labels.title} records`}>
          <header className="record-list-head">
            <h2 className="card-title">
              <CardHeading icon={Wallet} note={!loading && `${formatNumber(list.filtered.length)} ${list.filtered.length === 1 ? "record" : "records"}`}>{labels.title} records</CardHeading>
            </h2>
            {!loading && list.filtered.length > 0 && (
              <p className="record-list-total">{periodLabel} <strong>{formatLeones(filteredTotal)}</strong></p>
            )}
          </header>
          <ListToolbar
            list={list}
            searchLabel={`Search ${noun} records`}
            filterLabel="Period"
            allLabel="All time"
            filterOptions={Object.entries(ranges).map(([value, range]) => ({ value, label: range.label }))}
          />
          <div ref={areaRef} className="record-table">
            <Table
              caption={`${labels.title} records`}
              headers={["Date", labels.typeLabel, "Amount"]}
              numericColumns={[2]}
              showActions={canEdit}
              loading={loading}
              stackOnMobile
              empty={empty}
              rows={list.visible.map((record) => ({
                key: record.id,
                cells: [
                  <span key="date" className="two-line">
                    <strong>{longDate(record.recordedOn)}</strong>
                    <span>{weekday(record.recordedOn)}</span>
                  </span>,
                  <span key="type" className="cause-chip" style={{ "--cause-color": colorOf[typeKey(record.category)] ?? OTHER_COLOR }} title={record.category}>
                    <span className="cause-chip-text">{record.category}</span>
                  </span>,
                  <span key="amount" className="money-figure">
                    <small>Le</small>{formatAmount(record.amount)}
                  </span>,
                ],
                actions: canEdit && (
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
          </div>
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label={`${labels.title} record pages`} />}
        </Card>

        <div className="record-aside">
          <Card title={<CardHeading icon={PieChart}>By {labels.typeLabel.toLowerCase()}</CardHeading>} description={`${periodLabel}, the largest first.`}>
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true">
                <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
              </div>
            ) : typeSegments.length ? (
              <DonutChart segments={typeSegments} formatValue={compactLeones} centerLabel={periodLabel} caption={`${labels.title} by type, ${periodLabel.toLowerCase()}`} shareInLegend />
            ) : (
              <p className="card-empty-text">Nothing recorded for this view.</p>
            )}
          </Card>

          <Card
            className="finance-months-card"
            title={<CardHeading icon={ChartColumn}>Last {MONTHS_SHOWN} months</CardHeading>}
            description={<>{labels.title} each month{monthsMissing > 0 && <span className="missed-note">{monthsMissing} {monthsMissing === 1 ? "month" : "months"} with no records</span>}</>}
          >
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true"><span className="loading-skeleton" /><span className="loading-skeleton" /></div>
            ) : (
              <ColumnChart data={months} formatValue={compactLeones} caption={`${labels.title} in each of the last ${MONTHS_SHOWN} months`} valueLabel={labels.title} />
            )}
          </Card>
        </div>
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
