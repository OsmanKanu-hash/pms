// Dashboard: a one-screen summary of the main things on the farm.
//   1. Headline totals: live birds, eggs this month, total deaths, vaccines,
//      feed needed this month so far and this month's profit or loss.
//   2. Egg production and the flock by batch (what needs attention is in the
//      bell; roles that cannot see batches get it as a card instead).
//   3. Money, deaths by cause and vaccination status.
// View only: no links or switches on the page. Egg production and money are
// shown by month over the last 12 months; deaths by cause covers the last 30 days. On laptop and desktop screens the page is sized to the window, so it
// does not scroll; on tablets and phones the cards stack and scroll as usual.
// Every card checks the role first: what a role may not read is left out, and
// the rows close up so no gaps are left.
import {
  ArrowDownToLine, Bell, Bird, CircleCheck, Egg, Skull, Sun, Sunrise, Sunset, Syringe, TrendingDown,
  TrendingUp, TriangleAlert, Wallet, Wheat,
} from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../../auth/AuthContext.jsx";
import Badge from "../../components/Badge.jsx";
import Card from "../../components/Card.jsx";
import AreaChart from "../../components/charts/AreaChart.jsx";
import BarChart from "../../components/charts/BarChart.jsx";
import GroupedColumnChart from "../../components/charts/GroupedColumnChart.jsx";
import { compactNumber } from "../../components/charts/scale.js";
import SegmentedBar from "../../components/charts/SegmentedBar.jsx";
import Notice from "../../components/Notice.jsx";
import PageActions from "../../layout/PageActions.jsx";
import { batchLabel, formatKg, formatLeones, formatNumber, shiftDate, shortDate } from "../../lib/format.js";
import { colorForBirdType } from "../birds/birdTypes.js";
import { useFeedPlan } from "../feeding/useFeedPlan.js";
import { STATUS, dueText } from "../vaccines/schedule.js";
import { TREND_PERIODS, eggTotals, inRange, monthlyEggSeries, monthlyMoneySeries, monthsBackStart, periodRange } from "./dashboardData.js";
import KpiCard from "./KpiCard.jsx";
import { useDashboardOverview } from "./useDashboardOverview.js";

const CAUSE_LIMIT = 4; // causes shown; the rest are added up as "Other"
const GRID_COLUMNS = 3;
const FULL_BOARD = 6; // grid cells in two full rows of three
const MONTHS_SHOWN = 12; // months shown in the egg production and money charts

const plural = (count, word, many = `${word}s`) => `${formatNumber(count)} ${count === 1 ? word : many}`;
const sumAmounts = (records) => records.reduce((sum, record) => sum + (Number(record.amount) || 0), 0);

function downloadCsv(rows) {
  const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "farm-dashboard.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function CardSkeleton({ rows = 3 }) {
  return (
    <div className="skeleton-stack" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => <span key={index} className="loading-skeleton" />)}
    </div>
  );
}

// The "Needs attention" items, or the all-clear. Shown in the bell's panel (and
// as a card for roles that cannot see batches), so both always say the same thing.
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

// Breakpoints shared with components.css: below FIT_MIN_WIDTH the grid has two
// columns (one below 820px) and the page scrolls; at or above it the
// dashboard is sized to the window.
const TWO_COLUMNS = "(max-width: 1150px)";
const ONE_COLUMN = "(max-width: 820px)";
const FIT_MIN_WIDTH = 1151;
const FIT_MIN_HEIGHT = 520; // shorter than this, the cards would be too squashed to read
const FIT_BOTTOM_GAP = 20;

const columnsNow = () => (window.matchMedia(ONE_COLUMN).matches ? 1 : window.matchMedia(TWO_COLUMNS).matches ? 2 : GRID_COLUMNS);

function useGridColumns() {
  const [columns, setColumns] = useState(columnsNow);
  useEffect(() => {
    const queries = [window.matchMedia(TWO_COLUMNS), window.matchMedia(ONE_COLUMN)];
    const update = () => setColumns(columnsNow());
    queries.forEach((query) => query.addEventListener("change", update));
    return () => queries.forEach((query) => query.removeEventListener("change", update));
  }, []);
  return columns;
}

// Sizes the dashboard to end just above the bottom of the window, so the page
// does not scroll. Returns null (normal flow) on narrow or very short windows.
function useFitToWindow() {
  const ref = useRef(null);
  const [fit, setFit] = useState(null);
  useLayoutEffect(() => {
    const measure = () => {
      const element = ref.current;
      if (!element || window.innerWidth < FIT_MIN_WIDTH) return setFit(null);
      const top = element.getBoundingClientRect().top + window.scrollY;
      const frame = element.closest(".app-content-inner");
      const framePadding = frame ? parseFloat(getComputedStyle(frame).paddingBottom) || 0 : 0;
      const height = Math.floor(window.innerHeight - top - FIT_BOTTOM_GAP);
      // The negative margin cancels the page frame's bottom padding, leaving FIT_BOTTOM_GAP.
      return setFit(height >= FIT_MIN_HEIGHT ? { height, marginBottom: FIT_BOTTOM_GAP - framePadding } : null);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return [ref, fit];
}

// Lays cards out in rows. Each card asks for a width in columns; a card that
// does not fit on the current row starts a new one, and the card before it
// widens to close the gap. The last card fills its row. So no row is ever
// left with a hole, whatever the screen width or however many cards the role sees.
function BoardGrid({ cards }) {
  const columns = useGridColumns();
  const visible = cards.filter(Boolean);
  if (!visible.length) return null;
  const spans = [];
  let used = 0;
  visible.forEach((card) => {
    const span = Math.min(card.span, columns);
    if (used + span > columns) {
      spans[spans.length - 1] += columns - used;
      used = 0;
    }
    spans.push(span);
    used = (used + span) % columns;
  });
  if (used) spans[spans.length - 1] += columns - used;
  return (
    <div className="board-grid">
      {visible.map((card, index) => (
        <div key={card.key} className="board-cell" style={{ gridColumn: `span ${spans[index]}` }}>{card.node}</div>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const data = useDashboardOverview();
  const feedQuery = useFeedPlan();
  const { canRead } = useAuth();
  const [fitRef, fit] = useFitToWindow();
  const { date } = data;

  const overview = data.dashboardQuery.data;
  const summary = data.summaryQuery.data;
  const latestEggs = overview?.latestEggDay ?? null;
  const eggsRecordedToday = latestEggs?.date === date;
  const canReadMoney = canRead("income") && canRead("expenditure");
  const eggRecords = data.eggRecords;
  const mortality = useMemo(() => data.mortalityQuery.data ?? [], [data.mortalityQuery.data]);
  // Every death recorded, across all batches.
  const totalDeaths = useMemo(() => mortality.reduce((total, record) => total + (Number(record.deaths) || 0), 0), [mortality]);
  const income = useMemo(() => data.incomeQuery.data ?? [], [data.incomeQuery.data]);
  const spending = useMemo(() => data.expenditureQuery.data ?? [], [data.expenditureQuery.data]);
  const feedPlan = feedQuery.data;
  const feedTotal = feedPlan?.total ?? overview?.feed?.total ?? 0;

  // ----- Vaccines -----
  const upcoming = data.vaccineItems.filter((item) => !item.completed);
  const overdue = upcoming.filter((item) => item.status === "overdue");
  const dueSoon = upcoming.filter((item) => item.status === "due");
  const later = upcoming.filter((item) => item.status === "upcoming");
  const given = data.vaccineItems.length - upcoming.length;
  const overdueBatches = new Set(overdue.map((item) => item.batchId)).size;
  // Roles that cannot open the vaccine pages still get the farm-wide totals.
  const doses = data.canReadVaccines
    ? { given, total: data.vaccineItems.length }
    : { given: overview?.vaccinations?.completed ?? 0, total: overview?.vaccinations?.total ?? 0 };
  const dosesPercent = doses.total ? Math.round((doses.given / doses.total) * 100) : 0;

  // ----- What needs attention now, most urgent first -----
  const layerBatches = data.batches.filter((batch) => batch.birdType === "Layers" && batch.alive > 0);
  const attention = [];
  if (data.canReadVaccines && overdue.length) {
    attention.push({ key: "overdue", tone: "danger", icon: TriangleAlert, title: `${plural(overdue.length, "vaccine")} overdue`, detail: `In ${plural(overdueBatches, "batch", "batches")}` });
  }
  if (data.canReadMortality && data.weekDeaths > data.priorComparableDeaths) {
    attention.push({ key: "deaths", tone: "warning", icon: TrendingUp, title: "Deaths are up this week", detail: `${plural(data.weekDeaths, "death")} so far, against ${formatNumber(data.priorComparableDeaths)} by this point last week` });
  }
  if (data.canReadVaccines && dueSoon.length) {
    attention.push({ key: "due", tone: "warning", icon: Syringe, title: `${plural(dueSoon.length, "vaccine")} due this week`, detail: "Plan the doses before they fall overdue" });
  }
  if (data.canReadEggs && layerBatches.length && !eggsRecordedToday && !data.eggsQuery.isLoading) {
    attention.push({ key: "eggs", tone: "info", icon: Egg, title: "Today's eggs are not recorded yet", detail: latestEggs ? `Last recorded ${shortDate(latestEggs.date)}` : "No collections recorded yet" });
  }
  if (canReadMoney && data.hasMonthlyFinance && data.monthNet < 0) {
    attention.push({ key: "money", tone: "info", icon: TrendingDown, title: "Spending is ahead of income this month", detail: `${formatLeones(-data.monthNet)} more spent than earned` });
  }
  const attentionLoading = data.summaryQuery.isLoading || (data.canReadVaccines && data.vaccinesLoading) || (data.canReadMortality && data.mortalityQuery.isLoading);
  const alertCount = attention.filter((item) => item.tone !== "info").length;
  // What this role can see is what "all clear" can honestly speak for.
  const watched = [data.canReadVaccines && "vaccines", data.canReadEggs && "eggs", data.canReadMortality && "losses", canReadMoney && "money"].filter(Boolean);
  const clearList = !watched.length ? "" : watched.length > 1 ? `${watched.slice(0, -1).join(", ")} and ${watched.at(-1)} are on track.` : `${watched[0]} ${watched[0] === "money" ? "is" : "are"} on track.`;
  const clearText = clearList ? clearList[0].toUpperCase() + clearList.slice(1) : "";

  // ----- Flock by batch: each active batch with birds, newest first -----
  // Survival is rounded down, so a batch shows 100% only with no deaths. The
  // laying rate is for the last 7 days (eggs over layers counted each day).
  const flock = useMemo(() => {
    const weekFrom = shiftDate(date, -6);
    return data.batches.filter((batch) => batch.alive > 0).map((batch) => {
      let laying = null;
      if (batch.birdType === "Layers" && data.canReadEggs) {
        const recent = eggRecords.filter((record) => record.batchId === batch.id && record.recordedOn >= weekFrom && record.recordedOn <= date);
        const layers = recent.reduce((total, record) => total + (Number(record.layersAliveOnDate) || 0), 0);
        const eggs = recent.reduce((total, record) => total + (Number(record.eggs) || 0), 0);
        laying = layers ? Math.round((eggs / layers) * 100) : null;
      }
      return {
        id: batch.id,
        birdType: batch.birdType,
        arrivalDate: batch.arrivalDate,
        ageWeeks: Number(batch.ageWeeks) || 0,
        alive: Number(batch.alive) || 0,
        deaths: Number(batch.deaths) || 0,
        survival: batch.initialCount ? Math.floor((batch.alive / batch.initialCount) * 100) : 0,
        laying,
      };
    });
  }, [data.batches, data.canReadEggs, eggRecords, date]);
  const flockBirds = flock.reduce((total, batch) => total + batch.alive, 0);

  // ----- Headline totals -----
  const monthNet = data.monthNet;
  const kpis = [
    <KpiCard key="birds" label="Live birds" icon={Bird} loading={data.summaryQuery.isLoading} value={formatNumber(summary?.available ?? 0)} />,
    // Eggs from the 1st of the current month to today, all batches (from the server, so every role sees it).
    <KpiCard key="eggs" label="Eggs this month" icon={Egg} loading={data.dashboardQuery.isLoading} value={formatNumber(overview?.eggsThisMonth?.eggs ?? 0)} />,
    data.canReadMortality && (
      <KpiCard key="deaths" label="Total deaths" icon={Skull} loading={data.mortalityQuery.isLoading} value={formatNumber(totalDeaths)} />
    ),
    data.canReadVaccines
      ? <KpiCard key="vaccines" label="Vaccines overdue" icon={Syringe} loading={data.vaccinesLoading} value={formatNumber(overdue.length)} />
      : <KpiCard key="vaccines" label="Vaccines given" icon={Syringe} loading={data.dashboardQuery.isLoading} value={`${dosesPercent}%`} />,
    // Feed needed from the 1st of the current month to today, worked out by the server
    // day by day from each batch's type, age and live birds (feed given is not recorded).
    // Shown in whole kilograms; the exact figure is in the tooltip.
    <KpiCard
      key="feed" label="Feed this month" icon={Wheat} loading={data.dashboardQuery.isLoading}
      value={formatNumber(Math.round(overview?.feedThisMonth?.total ?? 0))} suffix="kg" fullValue={formatKg(overview?.feedThisMonth?.total ?? 0)}
    />,
    canReadMoney && (
      <KpiCard
        key="money" label={monthNet < 0 ? "Loss this month" : "Profit this month"} icon={Wallet}
        loading={data.incomeQuery.isLoading || data.expenditureQuery.isLoading}
        unit={monthNet < 0 ? "−Le" : "Le"} value={compactNumber(Math.abs(monthNet))} fullValue={formatLeones(Math.abs(monthNet))}
      />
    ),
  ].filter(Boolean);

  // ----- Deaths by cause: the last 30 days -----
  const period = "30d";
  const range = periodRange(period, date);
  const phrase = TREND_PERIODS[period].phrase;
  // Egg production is shown by month over the last 12 months.
  const eggPoints = useMemo(() => monthlyEggSeries(date, eggRecords, MONTHS_SHOWN), [date, eggRecords]);
  const eggPeriod = eggTotals(eggRecords, { from: monthsBackStart(date, MONTHS_SHOWN), to: date });
  const causes = useMemo(() => {
    const groups = Object.values(mortality.filter((record) => inRange(record, range)).reduce((all, record) => {
      const label = String(record.cause || "Unspecified").trim() || "Unspecified";
      const key = label.toLocaleLowerCase();
      all[key] ??= { label, value: 0 };
      all[key].value += Number(record.deaths) || 0;
      return all;
    }, {})).sort((a, b) => b.value - a.value);
    if (groups.length <= CAUSE_LIMIT) return groups;
    const rest = groups.slice(CAUSE_LIMIT - 1).reduce((sum, cause) => sum + cause.value, 0);
    return [...groups.slice(0, CAUSE_LIMIT - 1), { label: "Other causes", value: rest }];
  }, [mortality, range.from, range.to]); // eslint-disable-line react-hooks/exhaustive-deps
  const periodDeaths = causes.reduce((total, cause) => total + cause.value, 0);
  // Money is shown by month over the last 12 months, like egg production.
  const moneyPoints = useMemo(() => monthlyMoneySeries(date, income, spending, MONTHS_SHOWN), [date, income, spending]);
  const moneyRange = { from: monthsBackStart(date, MONTHS_SHOWN), to: date };
  const periodIncome = sumAmounts(income.filter((record) => inRange(record, moneyRange)));
  const periodSpending = sumAmounts(spending.filter((record) => inRange(record, moneyRange)));
  const periodNet = periodIncome - periodSpending;

  const exportSnapshot = () => downloadCsv([
    ["Figure", "Value"],
    ["Date", date],
    ["Live birds", summary?.available ?? ""],
    ["Active batches", data.canReadBatches ? data.batches.length : ""],
    ["Eggs this month", overview?.eggsThisMonth?.eggs ?? 0],
    ["Laying rate today (%)", eggsRecordedToday ? latestEggs.percent : ""],
    ["Total deaths", data.canReadMortality ? totalDeaths : ""],
    ["Vaccine doses given (%)", dosesPercent],
    ["Vaccines overdue", data.canReadVaccines ? overdue.length : ""],
    ["Vaccines due this week", data.canReadVaccines ? dueSoon.length : ""],
    ["Feed needed today (kg)", feedTotal],
    ["Feed needed this month (kg)", overview?.feedThisMonth?.total ?? 0],
    ...(canReadMoney ? [["Income this month (Le)", data.monthIncome], ["Spending this month (Le)", data.monthExpenditure], ["Net this month (Le)", monthNet]] : []),
  ]);

  const error = data.dashboardQuery.error ?? data.summaryQuery.error;

  // ----- Cards -----
  const eggCard = data.canReadEggs && {
    key: "eggs", span: 2,
    node: (
      <Card
        title="Egg production"
        description={eggPeriod.days ? `${formatNumber(eggPeriod.eggs)} eggs in the last 12 months · ${eggPeriod.rate}% average laying rate` : "Eggs collected each month"}
      >
        {data.eggsQuery.isLoading ? (
          <div className="loading-skeleton chart-skeleton" aria-hidden="true" />
        ) : eggPeriod.days ? (
          <AreaChart data={eggPoints} formatValue={(value) => `${formatNumber(value)} eggs`} caption="Eggs collected each month, last 12 months" valueLabel="Eggs" periodLabel="Month" maxLabels={MONTHS_SHOWN} points integer />
        ) : (
          <p className="card-empty-text">No eggs recorded in the last 12 months.</p>
        )}
      </Card>
    ),
  };

  const flockCard = data.canReadBatches && {
    key: "flock", span: 1,
    node: (
      <Card
        className="flock-card"
        title="Flock by batch"
        description={flock.length ? `${plural(flock.length, "active batch", "active batches")} · ${plural(flockBirds, "live bird")}` : "Each active batch at a glance."}
      >
        {data.batchesQuery.isLoading ? (
          <CardSkeleton />
        ) : flock.length ? (
          <div className="card-scroll">
            <ul className="flock-list">
              {flock.map((batch) => (
                <li key={batch.id} className="flock-row" style={{ "--flock-color": colorForBirdType(batch.birdType) }}>
                  <div className="flock-row-head">
                    <span className="flock-name" title={`${batchLabel(batch)} · ${plural(batch.deaths, "death")}`}>
                      <span className="flock-dot" aria-hidden="true" />
                      <strong>{batch.birdType}</strong>
                      <span className="flock-age">
                        {plural(batch.ageWeeks, "week")}
                        {batch.laying !== null && <span className="flock-laying"> · <strong>{batch.laying}% laying</strong></span>}
                      </span>
                    </span>
                    <span className="flock-count"><strong>{formatNumber(batch.alive)}</strong><span className="flock-count-unit"> birds</span></span>
                  </div>
                  <div className="flock-row-foot">
                    <span className="flock-meter" aria-hidden="true"><span style={{ width: `${batch.survival}%` }} /></span>
                    {batch.laying !== null && <span className="flock-laying-below" aria-hidden="true"><strong>{batch.laying}% laying</strong></span>}
                    <span className="flock-rates">{batch.survival}% survival</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="card-empty-text">No active batches. Register a batch to see it here.</p>
        )}
      </Card>
    ),
  };

  // Roles that cannot see batches (finance) keep "Needs attention" in that place.
  const attentionCard = !flockCard && watched.length > 0 && {
    key: "attention", span: 1,
    node: (
      <Card className="attention-card" title="Needs attention" description="Things to act on today.">
        <div className="card-scroll">
          <AttentionList loading={attentionLoading} items={attention} clearText={clearText} />
        </div>
      </Card>
    ),
  };

  const moneyCard = canReadMoney && {
    key: "money", span: 1,
    node: (
      <Card
        className="money-card"
        title="Money"
        description={periodIncome + periodSpending ? `Last 12 months · ${periodNet < 0 ? "net loss" : "net profit"} Le ${compactNumber(Math.abs(periodNet))}` : "Income and spending each month."}
      >
        {data.incomeQuery.isLoading || data.expenditureQuery.isLoading ? (
          <div className="loading-skeleton chart-skeleton" aria-hidden="true" />
        ) : (
          <div className="money-board">
            {periodIncome + periodSpending > 0 ? (
              <GroupedColumnChart
                series={[
                  { key: "income", label: "Income", color: "var(--brand-600)", total: `Le ${compactNumber(periodIncome)}` },
                  { key: "spending", label: "Spending", color: "var(--amber-500)", total: `Le ${compactNumber(periodSpending)}` },
                ]}
                data={moneyPoints}
                formatValue={formatLeones}
                caption="Income and spending each month, last 12 months"
                periodLabel="Month"
                maxLabels={6}
              />
            ) : (
              <p className="card-empty-text">No income or spending recorded in the last 12 months.</p>
            )}
          </div>
        )}
      </Card>
    ),
  };

  const causesCard = data.canReadMortality && {
    key: "causes", span: 1,
    node: (
      <Card title="Deaths by cause" description={periodDeaths ? `${plural(periodDeaths, "death")} in ${phrase}.` : `Losses in ${phrase}.`}>
        {data.mortalityQuery.isLoading ? (
          <CardSkeleton />
        ) : causes.length ? (
          <div className="card-scroll">
            <BarChart tone="danger" bars={causes.map((cause) => ({ ...cause, displayValue: formatNumber(cause.value) }))} />
          </div>
        ) : (
          <p className="card-empty-text">No deaths recorded in {phrase}.</p>
        )}
      </Card>
    ),
  };

  const vaccinationCard = {
    key: "vaccination", span: 1,
    node: (
      <Card
        title="Vaccination status"
        description={doses.total ? `${dosesPercent}% of scheduled doses given.` : "Scheduled doses across active batches."}
      >
        {(data.canReadVaccines ? data.vaccinesLoading : data.dashboardQuery.isLoading) ? (
          <CardSkeleton />
        ) : doses.total ? (
          <div className="vaccination-status">
            <SegmentedBar
              label="Scheduled vaccine doses"
              parts={data.canReadVaccines ? [
                { key: "done", label: STATUS.done.label, value: given, color: "var(--brand-500)", ink: "light" },
                { key: "due", label: STATUS.due.label, value: dueSoon.length, color: "var(--amber-500)", ink: "dark" },
                { key: "overdue", label: STATUS.overdue.label, value: overdue.length, color: "var(--red-600)", ink: "light" },
                { key: "upcoming", label: STATUS.upcoming.label, value: later.length, color: "var(--neutral-300)", ink: "dark" },
              ] : [
                { key: "done", label: "Given", value: doses.given, color: "var(--brand-500)", ink: "light" },
                { key: "left", label: "Not yet given", value: doses.total - doses.given, color: "var(--neutral-300)", ink: "dark" },
              ]}
            />
            {/* The most urgent dose: the list is sorted overdue first, then by due date. */}
            {data.canReadVaccines && upcoming.length > 0 && (
              <div className="vaccination-next">
                <h3 className="vaccination-next-title">Most urgent</h3>
                <div className="vaccination-next-item">
                  <span className="vaccination-next-text">
                    <strong>{upcoming[0].name}</strong>
                    <span>{batchLabel(upcoming[0].batch)} · {dueText(upcoming[0].batch, upcoming[0], date)}</span>
                  </span>
                  <Badge tone={STATUS[upcoming[0].status]?.tone}>{STATUS[upcoming[0].status]?.label}</Badge>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="card-empty-text">Register a batch to start its vaccine schedule.</p>
        )}
      </Card>
    ),
  };

  // Today's feeding fills the board for roles that see fewer of the cards above.
  const mainCards = [eggCard, flockCard, attentionCard, moneyCard, causesCard, vaccinationCard].filter(Boolean);
  const usedCells = mainCards.reduce((total, card) => total + card.span, 0);
  const feedingCard = usedCells < FULL_BOARD && canRead("feeding") && {
    key: "feeding", span: 1,
    node: (
      <Card title="Today's feeding" description="Worked out from each batch's type and age.">
        {feedQuery.isLoading ? (
          <CardSkeleton />
        ) : feedPlan?.birds ? (
          <div className="feed-today">
            <p className="card-hero"><strong>{formatKg(feedPlan.total)}</strong><span>for {plural(feedPlan.birds, "bird")}</span></p>
            <ul className="feed-times">
              {[["Morning", Sunrise, feedPlan.morning], ["Afternoon", Sun, feedPlan.afternoon], ["Evening", Sunset, feedPlan.evening]].map(([label, Icon, kg]) => (
                <li key={label}><Icon size={16} aria-hidden="true" /><span>{label}</span><strong>{formatKg(kg)}</strong></li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="card-empty-text">Register birds to see how much feed they need.</p>
        )}
      </Card>
    ),
  };

  return (
    <div
      ref={fitRef}
      className={`dashboard ${fit ? "is-fit" : ""}`.trim()}
      style={fit ? { height: fit.height, marginBottom: fit.marginBottom } : undefined}
    >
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

      <section className="kpi-row" aria-label="Farm totals">{kpis}</section>

      <BoardGrid cards={[...mainCards, feedingCard]} />
    </div>
  );
}
