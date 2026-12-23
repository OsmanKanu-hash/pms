// Finance: income and expenses on one page. Totals and the net for the month
// and year at the top; every entry in one table (switch between all, income
// and expenses, filter by period, search, pages); the split by category and
// the last six months beside it. Entries are added and edited in a dialog.
// Same layout as the Birds page: on a large enough window the page fills it
// exactly, and the table shows the entries that fit and pages through the rest.
// /finance?type=income or ?type=expense opens the page on that view.
import { ArrowDownRight, ArrowUpRight, ChartColumn, PieChart, Plus, Scale, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import ColumnChart from "../../components/charts/ColumnChart.jsx";
import DonutChart from "../../components/charts/DonutChart.jsx";
import PairedColumnChart from "../../components/charts/PairedColumnChart.jsx";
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
import { hasTwoDecimalsAtMost } from "@shared/validation.js";
import { dateProblem } from "../../lib/entryChecks.js";
import { formatAmount, formatLeones, formatNumber, longDate, today } from "../../lib/format.js";
import TransactionForm from "./TransactionForm.jsx";
import { useTransactionMutations, useTransactions } from "./useTransactions.js";

const MAX_AMOUNT = 999_999_999_999;
const DEFAULT_PAGE_SIZE = 10;
const MONTHS_SHOWN = 6;
const MINUS = "−";
// The largest categories of each kind get a colour each, in this order; the rest share "Other".
// Green and amber are left out: they mark income and expenses themselves.
const CATEGORY_COLORS = ["#3b82f6", "#7c4dff", "#e64980", "#15aabf"];
const OTHER_COLOR = "var(--neutral-400)";

// What each kind of entry is called, and the words its form uses.
const KINDS = {
  income: { kind: "income", title: "Income", noun: "income", plural: "Income", typeLabel: "Income type", placeholder: "e.g. Egg sales", recordAction: "Record income" },
  expenditure: { kind: "expenditure", title: "Expense", noun: "expense", plural: "Expenses", typeLabel: "Expense type", placeholder: "e.g. Feed purchase", recordAction: "Record expense" },
};
// The views of the table: the URL's ?type= value and the kind it shows (null = both).
const VIEWS = [
  { value: "all", label: "All", kind: null },
  { value: "income", label: "Income", kind: "income" },
  { value: "expense", label: "Expenses", kind: "expenditure" },
];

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
const categoryKey = (record) => `${record.kind}:${record.category.trim().toLowerCase()}`;
const ofKind = (records, kind) => records.filter((record) => record.kind === kind);
// Income less expenses.
const netOf = (records) => records.reduce((sum, record) => sum + (record.kind === "income" ? 1 : -1) * Number(record.amount || 0), 0);

function validate(values) {
  const amount = Number(values.amount);
  return {
    category: !values.category.trim() && "Enter what this is for.",
    recordedOn: dateProblem(values.recordedOn),
    amount: (values.amount === "" || !(amount > 0)) ? "Enter an amount greater than zero." : amount > MAX_AMOUNT ? "The amount cannot be more than Le 999,999,999,999. Check for extra digits." : !hasTwoDecimalsAtMost(amount) && "Use at most two decimal places.",
  };
}

// Categories grouped regardless of capitals or spacing, largest total first.
function groupByCategory(rows) {
  const groups = new Map();
  rows.forEach((record) => {
    const key = categoryKey(record);
    const group = groups.get(key) ?? { key, label: record.category.trim(), value: 0 };
    group.value += Number(record.amount || 0);
    groups.set(key, group);
  });
  return [...groups.values()].sort((left, right) => right.value - left.value);
}

// Short amounts for narrow places: "9.6M", "450K" (precise: "1.79M", "31.6M").
function compactAmount(value, precise = false) {
  const amount = Math.abs(Number(value) || 0);
  const units = [[1e9, "B"], [1e6, "M"], [1e3, "K"]];
  const [size, suffix] = units.find(([limit]) => amount >= limit) ?? [1, ""];
  const scaled = amount / size;
  const digits = !suffix ? 0 : precise ? (scaled < 10 ? 2 : scaled < 100 ? 1 : 0) : (scaled < 10 ? 1 : 0);
  return `${scaled.toLocaleString(undefined, { maximumFractionDigits: digits })}${suffix}`;
}
const compactLeones = (value) => `Le ${compactAmount(value)}`;
const sign = (value) => (value < 0 ? MINUS : "+");
// A difference with its sign and no currency, for the labels under the monthly chart: "+1.3M", "−210K".
const signedShort = (value) => (value ? `${sign(value)}${compactAmount(value)}` : "0");
const signedLeones = (value) => (value ? `${sign(value)}${formatLeones(Math.abs(value))}` : formatLeones(0));

// A headline amount, short with the currency smaller ("Le 31.6M"), signed when it is a difference.
const leValue = (amount, signed = false) => (
  <>{signed && amount ? sign(amount) : ""}<small className="metric-card-unit is-before">Le</small>{compactAmount(amount, true)}</>
);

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

export default function FinancePage() {
  const { canWrite } = useAuth();
  const canEdit = canWrite("income") && canWrite("expenditure");
  const incomeQuery = useTransactions("income");
  const expenseQuery = useTransactions("expenditure");
  const loading = incomeQuery.isLoading || expenseQuery.isLoading;
  const queryError = incomeQuery.error ?? expenseQuery.error;
  const date = today();
  const ranges = useMemo(() => periodRanges(date), [date]);
  const [pageRef, areaRef, fit, rowsThatFit] = useFitToWindow(loading);

  // Every entry, newest first; the server's order is kept within a day.
  const records = useMemo(() => {
    const tagged = [
      ...(incomeQuery.data ?? []).map((record, order) => ({ ...record, kind: "income", order })),
      ...(expenseQuery.data ?? []).map((record, order) => ({ ...record, kind: "expenditure", order })),
    ];
    return tagged.sort((left, right) => right.recordedOn.localeCompare(left.recordedOn) || left.order - right.order);
  }, [incomeQuery.data, expenseQuery.data]);

  // The view lives in the address, so a link (or the old Income and Expenditures pages) can open on it.
  const [searchParams, setSearchParams] = useSearchParams();
  const view = VIEWS.find((item) => item.value === searchParams.get("type")) ?? VIEWS[0];
  const viewRecords = useMemo(() => (view.kind ? ofKind(records, view.kind) : records), [records, view.kind]);

  const list = useListControls(viewRecords, {
    pageSize: rowsThatFit ?? DEFAULT_PAGE_SIZE,
    matches: (record, search, period) => (!period || inRange(record, ranges[period]))
      && (!search || [longDate(record.recordedOn), record.recordedOn, record.category, record.amount, KINDS[record.kind].title]
        .some((value) => String(value).toLowerCase().includes(search))),
  });

  // A new view starts on its first page.
  const { setPage } = list;
  const shownView = useRef(view.value);
  useEffect(() => {
    if (shownView.current === view.value) return;
    shownView.current = view.value;
    setPage(1);
  }, [view.value, setPage]);

  const chooseView = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value === "all") next.delete("type");
    else next.set("type", value);
    setSearchParams(next, { replace: true });
  };

  const editor = useRecordDialog({
    mutations: useTransactionMutations(),
    createEmpty: () => ({ kind: "income", recordedOn: today(), category: "", amount: "" }),
    validate,
    // The kind is chosen when an entry is created and cannot be changed afterwards.
    toPayload: (values, isEditing) => {
      const body = { recordedOn: values.recordedOn, category: values.category.trim(), amount: Number(values.amount) };
      return isEditing ? body : { kind: values.kind, ...body };
    },
    messages: { created: "Entry recorded.", updated: "Entry saved.", removed: "Entry deleted." },
  });
  const formKind = KINDS[editor.values.kind] ?? KINDS.income;

  const stats = useMemo(() => {
    const month = records.filter((record) => inRange(record, ranges.month));
    const lastMonth = records.filter((record) => inRange(record, ranges["last-month"]));
    const year = records.filter((record) => inRange(record, ranges.year));
    return {
      incomeMonth: sumAmounts(ofKind(month, "income")),
      expenseMonth: sumAmounts(ofKind(month, "expenditure")),
      incomeLastMonth: sumAmounts(ofKind(lastMonth, "income")),
      expenseLastMonth: sumAmounts(ofKind(lastMonth, "expenditure")),
      netMonth: netOf(month),
      netYear: netOf(year),
      incomeYear: sumAmounts(ofKind(year, "income")),
    };
  }, [records, ranges]);

  // Colours follow the category (by its all-time rank within its kind), so a filter never repaints them.
  const colorOf = useMemo(() => {
    const colors = {};
    for (const kind of Object.keys(KINDS)) {
      groupByCategory(ofKind(records, kind)).forEach((group, index) => { colors[group.key] = CATEGORY_COLORS[index] ?? OTHER_COLOR; });
    }
    return colors;
  }, [records]);
  const knownCategories = (kind) => groupByCategory(ofKind(records, kind)).map((group) => group.label);

  const periodLabel = list.filter ? ranges[list.filter].label : "All time";
  // The ring shows one kind: the view's, or on "All" where the money goes.
  const ringKind = view.kind ?? "expenditure";
  const ringSegments = useMemo(() => {
    const groups = groupByCategory(ofKind(list.filtered, ringKind));
    const named = groups.filter((group) => colorOf[group.key] !== OTHER_COLOR);
    const other = groups.filter((group) => colorOf[group.key] === OTHER_COLOR);
    const segments = named.map((group) => ({ key: group.key, label: group.label, value: group.value, color: colorOf[group.key] }));
    if (other.length) segments.push({ key: "other", label: `Other (${other.length})`, value: other.reduce((sum, group) => sum + group.value, 0), color: OTHER_COLOR });
    return segments;
  }, [list.filtered, ringKind, colorOf]);

  const months = useMemo(() => recentMonths(date, MONTHS_SHOWN).map((key) => {
    const own = records.filter((record) => record.recordedOn.startsWith(key));
    const income = ofKind(own, "income");
    const expenses = ofKind(own, "expenditure");
    const day = monthDate(key);
    return {
      label: day.toLocaleDateString(undefined, { month: "long", year: "numeric" }),
      axisLabel: day.toLocaleDateString(undefined, { month: "short" }),
      shortLabel: day.toLocaleDateString(undefined, { month: "narrow" }),
      highlight: key === date.slice(0, 7),
      income: income.length ? sumAmounts(income) : null,
      expenses: expenses.length ? sumAmounts(expenses) : null,
    };
  }), [records, date]);
  const monthsMissing = months.filter((month) => (view.kind === "income" ? month.income : view.kind ? month.expenses : month.income ?? month.expenses) === null).length;

  const listTotal = view.kind ? sumAmounts(list.filtered) : netOf(list.filtered);

  const recordButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate({ kind: view.kind ?? "income" })}>
      <Plus size={16} aria-hidden="true" />
      Record Entry
    </button>
  );

  const empty = list.isFiltering ? (
    <EmptyState icon={Wallet} title="No matching entries" description="Try a different search or period."
      action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
  ) : (
    <EmptyState icon={Wallet} title={view.kind ? `No ${KINDS[view.kind].noun} recorded yet` : "No entries yet"}
      description={canEdit ? "Record income and expenses as they happen to keep the farm's finances up to date." : "Income and expenses appear here once they are recorded."}
      action={canEdit && recordButton} />
  );

  return (
    <div
      ref={pageRef}
      className={`page-stack record-page finance is-view-${view.value} ${view.kind === "expenditure" ? "is-expenditure" : ""} ${fit ? "is-fit" : ""}`.replace(/\s+/g, " ").trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
      {canEdit && <PageActions>{recordButton}</PageActions>}

      {queryError && <Notice tone="error">{queryError.message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <section className="headline-stats" aria-label="Finance totals">
        <HeadlineCard
          label="Income this month" icon={TrendingUp} loading={loading} value={leValue(stats.incomeMonth)}
          hint={`${formatLeones(stats.incomeMonth)} · ${compactLeones(stats.incomeLastMonth)} last month`}
        />
        <HeadlineCard
          label="Expenses this month" icon={TrendingDown} loading={loading} value={leValue(stats.expenseMonth)}
          hint={`${formatLeones(stats.expenseMonth)} · ${compactLeones(stats.expenseLastMonth)} last month`}
        />
        <HeadlineCard
          label="Net this month" icon={Scale} loading={loading} value={leValue(stats.netMonth, true)}
          hint={`${stats.netMonth < 0 ? "Loss" : "Profit"} · ${signedLeones(stats.netMonth)}`}
        />
        <HeadlineCard
          label="Net this year" icon={Wallet} loading={loading} value={leValue(stats.netYear, true)}
          hint={stats.incomeYear ? `${stats.netYear < 0 ? "Loss" : "Profit"} · ${Math.round((stats.netYear / stats.incomeYear) * 100)}% of income` : "No income this year"}
        />
      </section>

      <div className="record-layout">
        <Card flush className="record-list" aria-label="Finance entries">
          <header className="record-list-head">
            <h2 className="card-title">
              <CardHeading icon={Wallet} note={!loading && `${formatNumber(list.filtered.length)} ${list.filtered.length === 1 ? "entry" : "entries"}`}>Entries</CardHeading>
            </h2>
            {!loading && list.filtered.length > 0 && (
              <p className="record-list-total">
                {periodLabel} · {view.kind ? KINDS[view.kind].plural.toLowerCase() : "net"}
                <strong className={!view.kind ? (listTotal < 0 ? "is-negative" : "is-positive") : undefined}>
                  {view.kind ? formatLeones(listTotal) : signedLeones(listTotal)}
                </strong>
              </p>
            )}
          </header>
          <ListToolbar
            list={list}
            searchLabel="Search entries"
            filterLabel="Period"
            allLabel="All time"
            filterOptions={Object.entries(ranges).map(([value, range]) => ({ value, label: range.label }))}
          >
            <div className="segmented" role="group" aria-label="Entries to show">
              {VIEWS.map((item) => (
                <button key={item.value} type="button" aria-pressed={view.value === item.value} onClick={() => chooseView(item.value)}>
                  {item.label}
                </button>
              ))}
            </div>
          </ListToolbar>
          <div ref={areaRef} className="record-table">
            <Table
              caption={view.kind ? KINDS[view.kind].plural : "Income and expenses"}
              headers={["Date", "Entry", "Category", "Amount"]}
              numericColumns={[3]}
              showActions={canEdit}
              loading={loading}
              stackOnMobile
              empty={empty}
              rows={list.visible.map((record) => {
                const isIncome = record.kind === "income";
                const kind = KINDS[record.kind];
                return {
                  key: `${record.kind}-${record.id}`,
                  cells: [
                    <span key="date" className="two-line">
                      <strong>{longDate(record.recordedOn)}</strong>
                      <span>{weekday(record.recordedOn)}</span>
                    </span>,
                    <span key="entry" className={`entry-pill ${isIncome ? "is-in" : "is-out"}`}>
                      {isIncome ? <ArrowUpRight size={14} aria-hidden="true" /> : <ArrowDownRight size={14} aria-hidden="true" />}
                      {isIncome ? "Income" : "Expense"}
                    </span>,
                    <span key="category" className="cause-chip" style={{ "--cause-color": colorOf[categoryKey(record)] ?? OTHER_COLOR }} title={record.category}>
                      <span className="cause-chip-text">{record.category}</span>
                    </span>,
                    <span key="amount" className={`money-figure ${isIncome ? "is-in" : "is-out"}`}>
                      <span aria-hidden="true">{isIncome ? "+" : MINUS}</span>
                      <span className="visually-hidden">{isIncome ? "Income of " : "Expense of "}</span>
                      <small>Le</small>{formatAmount(record.amount)}
                    </span>,
                  ],
                  actions: canEdit && (
                    <RowActions
                      label={`${record.category} on ${longDate(record.recordedOn)}`}
                      onEdit={() => editor.openEdit(record.id, { kind: record.kind, recordedOn: record.recordedOn, category: record.category, amount: String(record.amount) })}
                      onDelete={() => editor.removeRecord(record.id)}
                      confirmTitle={`Delete this ${kind.noun} entry?`}
                      confirmMessage={`${record.category}, ${formatLeones(record.amount)} on ${longDate(record.recordedOn)}, will be removed from the farm's totals.`}
                    />
                  ),
                };
              })}
            />
          </div>
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Entry pages" />}
        </Card>

        <div className="record-aside">
          <Card
            title={<CardHeading icon={PieChart}>{view.kind === "income" ? "Where the money comes from" : "Where the money goes"}</CardHeading>}
            description={`${KINDS[ringKind].plural} by category · ${periodLabel.toLowerCase()}`}
          >
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true">
                <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
              </div>
            ) : ringSegments.length ? (
              <DonutChart segments={ringSegments} formatValue={compactLeones} centerLabel={KINDS[ringKind].plural} caption={`${KINDS[ringKind].plural} by category, ${periodLabel.toLowerCase()}`} shareInLegend />
            ) : (
              <p className="card-empty-text">No {KINDS[ringKind].plural.toLowerCase()} for this view.</p>
            )}
          </Card>

          <Card
            className="finance-months-card"
            title={<CardHeading icon={ChartColumn}>{view.kind ? `${KINDS[view.kind].plural} by month` : "Income vs expenses"}</CardHeading>}
            description={<>Last {MONTHS_SHOWN} months{monthsMissing > 0 && <span className="missed-note">{monthsMissing} with no records</span>}</>}
          >
            {loading ? (
              <div className="skeleton-stack" aria-hidden="true"><span className="loading-skeleton" /><span className="loading-skeleton" /></div>
            ) : view.kind ? (
              <ColumnChart
                data={months.map((month) => ({ ...month, value: view.kind === "income" ? month.income : month.expenses }))}
                formatValue={compactLeones}
                caption={`${KINDS[view.kind].plural} in each of the last ${MONTHS_SHOWN} months`}
                valueLabel={KINDS[view.kind].plural}
              />
            ) : (
              <PairedColumnChart
                data={months.map((month) => ({ ...month, values: [month.income, month.expenses] }))}
                series={[{ label: "Income", className: "is-income" }, { label: "Expenses", className: "is-expense" }]}
                formatValue={compactLeones}
                formatDifference={signedShort}
                caption={`Income and expenses in each of the last ${MONTHS_SHOWN} months`}
              />
            )}
          </Card>
        </div>
      </div>

      <Dialog
        open={editor.isOpen}
        title={editor.isEditing ? `Edit ${formKind.noun} entry` : "Record entry"}
        description={editor.isEditing ? "Correct this entry." : "Add income or an expense to the farm's records."}
        onClose={editor.close}
        dismissible={!editor.isSaving}
      >
        {!editor.isEditing && (
          <div className="segmented is-wide dialog-kind" role="group" aria-label="Kind of entry">
            {Object.values(KINDS).map((item) => (
              <button key={item.kind} type="button" aria-pressed={editor.values.kind === item.kind} onClick={() => editor.setValue("kind", item.kind)}>
                {item.kind === "income" ? <ArrowUpRight size={15} aria-hidden="true" /> : <ArrowDownRight size={15} aria-hidden="true" />}
                {item.kind === "income" ? "Income" : "Expense"}
              </button>
            ))}
          </div>
        )}
        <TransactionForm editor={editor} labels={formKind} knownTypes={knownCategories(formKind.kind)} />
      </Dialog>
    </div>
  );
}
