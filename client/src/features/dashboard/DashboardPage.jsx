// Dashboard: today's key figures, egg production over the year, what needs
// attention now, and short summaries of vaccines, losses and money that link
// to their pages. Cards a role may not read are left out rather than shown empty.
// Uses the shared header (greeting) and the same components as the list pages.
import { ArrowDownToLine, ArrowRight, Bell, Bird, CircleCheck, Egg, ShieldCheck, Skull, Syringe, TrendingDown, TrendingUp, TriangleAlert, Wheat } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import Badge from "../../components/Badge.jsx";
import Card from "../../components/Card.jsx";
import BarChart from "../../components/charts/BarChart.jsx";
import ColumnChart from "../../components/charts/ColumnChart.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Notice from "../../components/Notice.jsx";
import StatCard from "../../components/StatCard.jsx";
import PageActions from "../../layout/PageActions.jsx";
import { batchLabel, formatKg, formatLeones, formatNumber, percentOf, shortDate } from "../../lib/format.js";
import { STATUS, dueText } from "../vaccines/schedule.js";
import { useDashboardOverview } from "./useDashboardOverview.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const UPCOMING_LIMIT = 5;
const CAUSE_LIMIT = 5;

// First day ("YYYY-MM-DD") of each period the money card can show.
function periodStart(period, date) {
  const [year, month] = date.split("-").map(Number);
  if (period === "year") return `${year}-01-01`;
  if (period === "quarter") {
    const first = new Date(year, month - 3, 1);
    return `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, "0")}-01`;
  }
  return `${date.slice(0, 7)}-01`;
}
const PERIODS = { month: "This month", quarter: "Last 3 months", year: "This year" };

const sumAmounts = (records) => records.reduce((sum, record) => sum + Number(record.amount || 0), 0);
const plural = (count, word, many = `${word}s`) => `${formatNumber(count)} ${count === 1 ? word : many}`;

function downloadCsv(rows) {
  const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "farm-dashboard.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function CardLink({ to, children }) {
  return <Link className="card-link" to={to}>{children}<ArrowRight size={14} aria-hidden="true" /></Link>;
}

function CardSkeleton({ rows = 3 }) {
  return (
    <div className="skeleton-stack" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => <span key={index} className="loading-skeleton" />)}
    </div>
  );
}

// The "Needs attention" items, or the all-clear. Shown in the card and in the
// bell's panel, so both always say the same thing.
function AttentionList({ loading, items, clearText }) {
  if (loading) return <CardSkeleton />;
  if (!items.length) {
    return (
      <div className="attention-clear">
        <CircleCheck size={22} aria-hidden="true" />
        <strong>Nothing needs attention</strong>
        <span>{clearText}</span>
      </div>
    );
  }
  return (
    <ul className="attention-list">
      {items.map((item) => (
        <li key={item.key} className={`attention-item tone-${item.tone}`}>
          <span className="attention-icon"><item.icon size={16} aria-hidden="true" /></span>
          <span className="attention-text">
            <strong>{item.title}</strong>
            <span>{item.detail}</span>
            <Link to={item.to}>{item.action}</Link>
          </span>
        </li>
      ))}
    </ul>
  );
}

// The header bell: shows how many alerts there are and opens a panel with the
// list. The panel follows the button in the page, so Tab moves into it.
// Escape closes it and returns focus to the bell; so does a click elsewhere.
function AttentionBell({ count, children }) {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);
  const panelId = useId();
  const headingId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setIsOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return (
    <div className="bell-menu" ref={wrapperRef}>
      <button
        ref={buttonRef}
        className="icon-button header-bell"
        type="button"
        aria-label={count ? `Needs attention: ${plural(count, "farm alert")}` : "Needs attention: no farm alerts"}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        <Bell size={18} aria-hidden="true" />
        {count > 0 && <span className="header-bell-count" aria-hidden="true">{count}</span>}
      </button>
      <section className="bell-panel" id={panelId} aria-labelledby={headingId} hidden={!isOpen}>
        <header className="bell-panel-header">
          <h2 id={headingId}>Needs attention</h2>
          <p>Things to act on today.</p>
        </header>
        {children}
      </section>
    </div>
  );
}

export default function DashboardPage() {
  const data = useDashboardOverview();
  const { canRead, canWrite } = useAuth();
  const { date } = data;
  const thisYear = Number(date.slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [flock, setFlock] = useState("all");
  const [period, setPeriod] = useState("month");

  const overview = data.dashboardQuery.data;
  const summary = data.summaryQuery.data;
  const latestEggs = overview?.latestEggDay ?? null;
  const eggsRecordedToday = latestEggs?.date === date;
  const canReadIncome = canRead("income");
  const canReadExpenditure = canRead("expenditure");

  // ----- Egg production by month -----
  const flockOptions = data.batches.filter((batch) => data.eggRecords.some((record) => record.batchId === batch.id));
  const eggYears = [...new Set([thisYear, ...data.eggRecords.map((record) => Number(record.recordedOn.slice(0, 4)))])].sort((a, b) => b - a);
  const monthlyEggs = useMemo(() => {
    const records = data.eggRecords.filter((record) => record.recordedOn.startsWith(String(year)) && (flock === "all" || record.batchId === flock));
    return MONTHS.map((label, index) => {
      const month = records.filter((record) => Number(record.recordedOn.slice(5, 7)) === index + 1);
      return {
        label,
        axisLabel: label.slice(0, 3),
        shortLabel: label[0],
        value: month.length ? month.reduce((sum, record) => sum + Number(record.eggs || 0), 0) : null,
        highlight: year === thisYear && index + 1 === Number(date.slice(5, 7)),
      };
    });
  }, [data.eggRecords, year, flock, thisYear, date]);
  const yearEggTotal = monthlyEggs.reduce((sum, month) => sum + (month.value ?? 0), 0);
  const hasYearEggs = monthlyEggs.some((month) => month.value !== null);

  // ----- Vaccines -----
  const upcoming = data.vaccineItems.filter((item) => !item.completed);
  const overdue = upcoming.filter((item) => item.status === "overdue");
  const dueSoon = upcoming.filter((item) => item.status === "due");
  const overdueBatches = new Set(overdue.map((item) => item.batchId)).size;

  // ----- Money for the chosen period -----
  const from = periodStart(period, date);
  const inPeriod = (record) => record.recordedOn >= from && record.recordedOn <= date;
  const income = sumAmounts((data.incomeQuery.data ?? []).filter(inPeriod));
  const spending = sumAmounts((data.expenditureQuery.data ?? []).filter(inPeriod));
  const net = income - spending;
  const moneyLoading = (canReadIncome && data.incomeQuery.isLoading) || (canReadExpenditure && data.expenditureQuery.isLoading);

  // ----- What needs attention now, most urgent first -----
  const layerBatches = data.batches.filter((batch) => batch.birdType === "Layers" && batch.alive > 0);
  const attention = [];
  if (data.canReadVaccines && overdue.length) {
    attention.push({ key: "overdue", tone: "danger", icon: TriangleAlert, title: `${plural(overdue.length, "vaccine")} overdue`, detail: `In ${plural(overdueBatches, "batch", "batches")}`, to: "/vaccines", action: "Open checklist" });
  }
  if (data.canReadMortality && data.weekDeaths > data.priorComparableDeaths) {
    attention.push({ key: "deaths", tone: "warning", icon: TrendingUp, title: "Deaths are up this week", detail: `${plural(data.weekDeaths, "death")} so far, against ${formatNumber(data.priorComparableDeaths)} by this point last week`, to: "/mortality", action: "See records" });
  }
  if (data.canReadVaccines && dueSoon.length) {
    attention.push({ key: "due", tone: "warning", icon: Syringe, title: `${plural(dueSoon.length, "vaccine")} due this week`, detail: "Plan the doses before they fall overdue", to: "/vaccines", action: "Open checklist" });
  }
  if (data.canReadEggs && layerBatches.length && !eggsRecordedToday && !data.eggsQuery.isLoading) {
    attention.push({ key: "eggs", tone: "info", icon: Egg, title: "Today's eggs are not recorded yet", detail: latestEggs ? `Last recorded ${shortDate(latestEggs.date)}` : "No collections recorded yet", to: "/eggs", action: canWrite("eggs") ? "Record eggs" : "See records" });
  }
  if (canReadIncome && canReadExpenditure && data.hasMonthlyFinance && data.monthNet < 0) {
    attention.push({ key: "money", tone: "info", icon: TrendingDown, title: "Spending is ahead of income this month", detail: `${formatLeones(-data.monthNet)} more spent than earned`, to: "/expenditure", action: "See spending" });
  }
  const attentionLoading = data.summaryQuery.isLoading || (data.canReadVaccines && data.vaccinesLoading) || (data.canReadMortality && data.mortalityQuery.isLoading);
  const alertCount = attention.filter((item) => item.tone !== "info").length;
  // What this role can see is what "all clear" can honestly speak for.
  const watched = [data.canReadVaccines && "vaccines", data.canReadEggs && "eggs", data.canReadMortality && "losses", canReadIncome && canReadExpenditure && "money"].filter(Boolean);
  const clearList = !watched.length ? "" : watched.length > 1 ? `${watched.slice(0, -1).join(", ")} and ${watched.at(-1)} are on track.` : `${watched[0]} ${watched[0] === "money" ? "is" : "are"} on track.`;
  const clearText = clearList ? clearList[0].toUpperCase() + clearList.slice(1) : "";

  const exportSnapshot = () => downloadCsv([
    ["Figure", "Value"],
    ["Date", date],
    ["Live birds", summary?.available ?? ""],
    ["Active batches", data.canReadBatches ? data.batches.length : ""],
    ["Eggs today", eggsRecordedToday ? latestEggs.eggs : "Not recorded"],
    ["Laying rate today (%)", eggsRecordedToday ? latestEggs.percent : ""],
    ["Deaths this week", data.canReadMortality ? data.weekDeaths : ""],
    ["Vaccines overdue", data.canReadVaccines ? overdue.length : ""],
    ["Vaccines due this week", data.canReadVaccines ? dueSoon.length : ""],
    ["Feed needed today (kg)", overview?.feed?.total ?? ""],
    ...(canReadIncome ? [[`Income, ${PERIODS[period].toLowerCase()} (Le)`, income]] : []),
    ...(canReadExpenditure ? [[`Spending, ${PERIODS[period].toLowerCase()} (Le)`, spending]] : []),
  ]);

  const statsLoading = data.summaryQuery.isLoading || data.dashboardQuery.isLoading;
  const error = data.dashboardQuery.error ?? data.summaryQuery.error;

  return (
    <div className="page-stack">
      <PageActions>
        <button className="secondary-button" type="button" onClick={exportSnapshot}>
          <ArrowDownToLine size={16} aria-hidden="true" />
          Export
        </button>
        {watched.length > 0 && (
          <AttentionBell count={alertCount}>
            <AttentionList loading={attentionLoading} items={attention} clearText={clearText} />
          </AttentionBell>
        )}
      </PageActions>

      {error && <Notice tone="error">{error.message}</Notice>}

      <section className="stat-grid" aria-label="Today on the farm">
        <StatCard
          label="Live birds" icon={Bird} tone="brand" loading={statsLoading}
          value={formatNumber(summary?.available ?? 0)}
          hint={data.canReadBatches ? `In ${plural(data.batches.length, "active batch", "active batches")}` : "Alive on the farm"}
        />
        {eggsRecordedToday ? (
          <StatCard label="Eggs today" icon={Egg} tone="warning" loading={statsLoading} value={formatNumber(latestEggs.eggs)} hint={`${latestEggs.percent}% laying rate`} />
        ) : (
          <StatCard
            label="Eggs today" icon={Egg} tone="warning" loading={statsLoading} textValue value="Not recorded"
            hint={latestEggs ? `Last: ${formatNumber(latestEggs.eggs)} on ${shortDate(latestEggs.date)}` : "No eggs recorded yet"}
          />
        )}
        {data.canReadMortality ? (
          <StatCard
            label="Deaths this week" icon={Skull} tone="danger" loading={data.mortalityQuery.isLoading}
            value={formatNumber(data.weekDeaths)}
            hint={`${formatNumber(data.priorComparableDeaths)} by this point last week`}
          />
        ) : (
          <StatCard
            label="Vaccines given" icon={ShieldCheck} tone="danger" loading={statsLoading}
            value={`${percentOf(overview?.vaccinations?.completed ?? 0, overview?.vaccinations?.total ?? 0)}%`}
            hint={`${formatNumber(overview?.vaccinations?.completed ?? 0)} of ${formatNumber(overview?.vaccinations?.total ?? 0)} doses`}
          />
        )}
        <StatCard
          label="Feed needed today" icon={Wheat} tone="info" loading={statsLoading}
          value={formatKg(overview?.feed?.total ?? 0)}
          hint={`For ${plural(overview?.feed?.birds ?? 0, "bird")}`}
        />
      </section>

      <div className="overview-main">
        {data.canReadEggs && (
          <Card
            title="Egg production"
            description={hasYearEggs ? `${formatNumber(yearEggTotal)} eggs collected in ${year}` : `Eggs collected each month in ${year}`}
            actions={
              <>
                {flockOptions.length > 1 && (
                  <label className="toolbar-select">
                    <span className="visually-hidden">Batch</span>
                    <select value={flock} onChange={(event) => setFlock(event.target.value)}>
                      <option value="all">All batches</option>
                      {flockOptions.map((batch) => <option key={batch.id} value={batch.id}>{batchLabel(batch)}</option>)}
                    </select>
                  </label>
                )}
                <label className="toolbar-select toolbar-select-compact">
                  <span className="visually-hidden">Year</span>
                  <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
                    {eggYears.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
              </>
            }
          >
            {data.eggsQuery.isLoading ? (
              <div className="loading-skeleton chart-skeleton" aria-hidden="true" />
            ) : hasYearEggs ? (
              <ColumnChart data={monthlyEggs} formatValue={formatNumber} caption={`Eggs collected each month in ${year}`} valueLabel="Eggs" />
            ) : (
              <EmptyState
                icon={Egg}
                title={`No eggs recorded in ${year}`}
                description="Monthly totals appear here once collections are recorded."
                action={canWrite("eggs") && <Link className="primary-button" to="/eggs">Record eggs</Link>}
              />
            )}
          </Card>
        )}

        {watched.length > 0 && (
        <Card className="attention-card" title="Needs attention" description="Things to act on today.">
          <AttentionList loading={attentionLoading} items={attention} clearText={clearText} />
        </Card>
        )}
      </div>

      <div className="overview-row">
        {data.canReadVaccines && (
          <Card title="Upcoming vaccines" description="Overdue first, then by due date." actions={<CardLink to="/vaccines">All</CardLink>}>
            {data.vaccinesLoading ? (
              <CardSkeleton rows={4} />
            ) : upcoming.length ? (
              <ul className="overview-list">
                {upcoming.slice(0, UPCOMING_LIMIT).map((item) => (
                  <li key={`${item.batchId}-${item.vaccineId}`} className="overview-list-item">
                    <span className="overview-list-text">
                      <strong>{item.name}</strong>
                      <span>{batchLabel(item.batch)} · {dueText(item.batch, item, date)}</span>
                    </span>
                    <Badge tone={STATUS[item.status]?.tone}>{STATUS[item.status]?.label}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="card-empty-text">{data.batches.length ? "Every scheduled vaccine has been given." : "Register a batch to see its schedule."}</p>
            )}
          </Card>
        )}

        {data.canReadMortality && (
          <Card title="Deaths by cause" description="All recorded losses." actions={<CardLink to="/mortality">Records</CardLink>}>
            {data.mortalityQuery.isLoading ? (
              <CardSkeleton />
            ) : data.mortalityByCause.length ? (
              <BarChart tone="danger" bars={data.mortalityByCause.slice(0, CAUSE_LIMIT).map((cause) => ({ ...cause, displayValue: formatNumber(cause.value) }))} />
            ) : (
              <p className="card-empty-text">No deaths recorded.</p>
            )}
          </Card>
        )}

        {canReadIncome && (
          <Card
            title="Money"
            description="Income and spending recorded."
            actions={
              <label className="toolbar-select toolbar-select-compact">
                <span className="visually-hidden">Period</span>
                <select value={period} onChange={(event) => setPeriod(event.target.value)}>
                  {Object.entries(PERIODS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            }
          >
            {moneyLoading ? (
              <CardSkeleton />
            ) : (
              <>
                <BarChart
                  maxValue={Math.max(income, spending, 1)}
                  bars={[
                    { label: "Income", value: income, displayValue: formatLeones(income), color: "var(--brand-500)" },
                    ...(canReadExpenditure ? [{ label: "Spending", value: spending, displayValue: formatLeones(spending), color: "var(--amber-500)" }] : []),
                  ]}
                />
                {canReadExpenditure && (
                  <p className={`money-net ${net < 0 ? "is-negative" : ""}`.trim()}>
                    <span>{net < 0 ? "Net loss" : "Net"}</span>
                    <strong>{formatLeones(Math.abs(net))}</strong>
                  </p>
                )}
              </>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
