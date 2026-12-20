// Analysis: the farm's figures for any period, laid out like a business
// report. A filter bar sets the period, bird type and batch and searches the
// lists; every card below follows it.
//   1. Six headline totals, each against the period before.
//   2. A trend chart (any figure, this period against the last), a ring chart
//      by bird type and the losses by cause.
//   3. Batch performance, the flock summary and vaccine alerts.
//   4. Profit by month for a chosen year, recent records and money by category.
// The records come from the server for the chosen period and the one before
// (GET /api/analysis/records); the filters and search work on them here. The
// filters are kept in the address, so a view can be bookmarked or shared.
import { BIRD_TYPES } from "@shared/permissions.js";
import {
  ArrowDownToLine, ArrowRight, Bird, CalendarDays, Egg, Feather, HeartPulse, Layers, Percent, Receipt, RotateCcw,
  ShieldCheck, Skull, TrendingDown, TrendingUp, TriangleAlert, Wallet, Wheat,
} from "lucide-react";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import Badge from "../../components/Badge.jsx";
import Card from "../../components/Card.jsx";
import DonutChart from "../../components/charts/DonutChart.jsx";
import LineChart from "../../components/charts/LineChart.jsx";
import ProfitColumnChart from "../../components/charts/ProfitColumnChart.jsx";
import RankBarChart from "../../components/charts/RankBarChart.jsx";
import { compactNumber } from "../../components/charts/scale.js";
import Notice from "../../components/Notice.jsx";
import SearchInput from "../../components/SearchInput.jsx";
import PageActions from "../../layout/PageActions.jsx";
import { batchLabel, formatKg, formatLeones, formatNumber, shortDate, today } from "../../lib/format.js";
import { colorForBirdType } from "../birds/birdTypes.js";
import {
  BATCH_SORTS, METRICS, PERIODS, SHARE_METRICS, batchRows, categoryTotals, describeRange, flockSummary, headline,
  lossesByCause, monthlyProfit, normalise, periodRange, previousRange, recentRecords, scopeBatches, shareByType,
  splitRecords, trend, vaccineAlerts,
} from "./analysisData.js";
import { useAnalysisRecords } from "./useAnalysisRecords.js";

// Categorical colours, always in this order (checked for colour-blind separation).
const SERIES_COLORS = ["#2f8a57", "#3b82f6", "#f59f00", "#7c4dff", "#e64980"];
const OTHER_COLOR = "var(--neutral-400)";
const ICON_TONES = ["green", "blue", "orange", "violet", "pink"];
const TABLE_ROWS = 5;
const LIST_ROWS = 5;
const EMPTY_SPLIT = { current: { eggs: [], deaths: [], feed: [], money: [] }, previous: { eggs: [], deaths: [], feed: [], money: [] } };

const plural = (count, word, many = `${word}s`) => `${formatNumber(count)} ${count === 1 ? word : many}`;
const money = (value) => `${value < 0 ? "−" : ""}Le ${compactNumber(Math.abs(value))}`;

function formatMetric(unit, value) {
  if (value === null || value === undefined) return "No records";
  if (unit === "percent") return `${value}%`;
  if (unit === "kg") return `${formatNumber(Math.round(value))} kg`;
  if (unit === "leones") return formatLeones(value);
  return formatNumber(value);
}

function downloadCsv(rows, name) {
  const csv = rows.map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

// ----- Small pieces -----

// One headline total: label, total, change against the previous period, icon.
function MetricCard({ label, icon: Icon, value, unit, suffix, fullValue, change, compare, loading }) {
  return (
    <article className="metric-card">
      <div className="metric-card-text">
        <span className="metric-card-label">{label}</span>
        {loading ? (
          <span className="loading-skeleton metric-card-skeleton" aria-hidden="true" />
        ) : (
          <strong className="metric-card-value" title={fullValue}>
            {unit && <span className="metric-card-unit">{unit}</span>}
            {value}
            {suffix && <span className="metric-card-unit is-after">{suffix}</span>}
            {fullValue && <span className="visually-hidden"> ({fullValue})</span>}
          </strong>
        )}
        <span className="metric-card-change">
          {change ? (
            <>
              <span aria-hidden="true">{change.direction > 0 ? "▲" : change.direction < 0 ? "▼" : "●"}</span>
              <span className="visually-hidden">{change.direction > 0 ? "Up" : change.direction < 0 ? "Down" : "No change"}</span>
              {` ${change.text} ${compare}`}
            </>
          ) : "No earlier records to compare"}
        </span>
      </div>
      <span className="metric-card-icon" aria-hidden="true"><Icon size={30} strokeWidth={1.6} /></span>
    </article>
  );
}

// A small select in a card's header, like "This month ▾" in a report.
function CardSelect({ label, value, options, onChange }) {
  return (
    <label className="card-select">
      <span className="visually-hidden">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </label>
  );
}

function ViewAll({ to, children }) {
  return (
    <Link className="view-all-link" to={to}>
      {children} <ArrowRight size={14} aria-hidden="true" />
    </Link>
  );
}

function CardSkeleton({ rows = 4 }) {
  return (
    <div className="skeleton-stack" aria-hidden="true">
      {Array.from({ length: rows }, (_, index) => <span key={index} className="loading-skeleton" />)}
    </div>
  );
}

const RECENT_ICONS = {
  eggs: { icon: Egg, tone: "violet" },
  deaths: { icon: Skull, tone: "orange" },
  income: { icon: Wallet, tone: "green" },
  expenditure: { icon: Receipt, tone: "pink" },
};

// ----- Page -----

export default function AnalysisPage() {
  const { canRead } = useAuth();
  const [params, setParams] = useSearchParams();
  const date = today();
  const currentYear = Number(date.slice(0, 4));

  // Filters live in the address: ?period=month&type=Layers&batch=…&q=…
  const read = (key, fallback) => params.get(key) ?? fallback;
  const filters = {
    q: read("q", ""),
    period: read("period", "30d"),
    from: read("from", ""),
    to: read("to", ""),
    birdType: read("type", "all"),
    batchId: read("batch", "all"),
    metric: read("metric", "eggs"),
    share: read("share", "birds"),
    sort: read("sort", "alive"),
    moneyKind: read("money", "expenditure"),
    year: Number(read("year", String(currentYear))) || currentYear,
  };
  const setFilter = (changes) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === "" || value === null || value === undefined) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };
  const resetFilters = () => setParams(new URLSearchParams(), { replace: true });
  const filtered = ["q", "period", "from", "to", "type", "batch"].some((key) => params.has(key));

  const range = periodRange(filters.period, date, { from: filters.from, to: filters.to });
  const previous = previousRange(range);
  const query = useAnalysisRecords(previous.from, range.to);
  const yearQuery = useAnalysisRecords(`${filters.year}-01-01`, filters.year === currentYear ? date : `${filters.year}-12-31`);
  const records = query.data;
  const loading = query.isLoading;
  const search = normalise(filters.q);

  const allBatches = useMemo(() => records?.batches ?? [], [records]);
  const scope = useMemo(() => scopeBatches(allBatches, filters), [allBatches, filters.birdType, filters.batchId]); // eslint-disable-line react-hooks/exhaustive-deps
  const split = useMemo(
    () => (records ? splitRecords(records, scope, range, previous) : EMPTY_SPLIT),
    [records, scope, range.from, range.to], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const figures = headline(split);
  const compare = filters.period === "today" ? "vs yesterday" : "vs previous";
  const batchFiltered = filters.birdType !== "all" || filters.batchId !== "all";
  const chosenBatch = allBatches.find((batch) => batch.id === filters.batchId);
  const batchOptions = allBatches
    .filter((batch) => filters.birdType === "all" || batch.birdType === filters.birdType)
    .sort((a, b) => (a.status === b.status ? b.arrivalDate.localeCompare(a.arrivalDate) : a.status === "active" ? -1 : 1));

  // ----- Card data -----
  const metric = METRICS.find((item) => item.id === filters.metric) ?? METRICS[0];
  const trendData = trend(metric.id, split, range, previous);
  const sizeWord = { day: "Day", week: "Week", month: "Month" }[trendData.size];
  const shareMetric = SHARE_METRICS.find((item) => item.id === filters.share) ?? SHARE_METRICS[0];
  const shares = shareByType(shareMetric.id, scope, split, BIRD_TYPES).map((item) => ({ ...item, color: colorForBirdType(item.label) }));
  const losses = lossesByCause(split, search);
  const batches = batchRows(scope, split, filters.sort, search);
  const flock = flockSummary(scope, records ?? { feed: [], vaccines: [] });
  const alerts = vaccineAlerts(scope, records ?? { vaccines: [] }, date, search);
  const profit = monthlyProfit(yearQuery.data, filters.year, date);
  const yearProfit = profit.reduce((total, month) => total + (month.value ?? 0), 0);
  const recent = recentRecords(scope, split, search, LIST_ROWS);
  const categories = categoryTotals(split, filters.moneyKind, search);
  const categoryBars = [
    ...categories.slice(0, 4).map((item, index) => ({ key: item.label, label: item.label, value: item.value, color: SERIES_COLORS[index] })),
    ...(categories.length > 4 ? [{ key: "other", label: "Other", value: categories.slice(4).reduce((total, item) => total + item.value, 0), color: OTHER_COLOR }] : []),
  ];
  const firstYear = Math.min(currentYear, ...allBatches.map((batch) => Number(batch.arrivalDate.slice(0, 4))));
  const years = Array.from({ length: currentYear - firstYear + 1 }, (_, index) => currentYear - index);

  const exportView = () => downloadCsv([
    ["Analysis", describeRange(range)],
    ["Bird type", filters.birdType === "all" ? "All" : filters.birdType],
    ["Batch", filters.batchId === "all" ? "All" : batchLabel(chosenBatch)],
    [],
    ["Figure", "This period", "Previous period"],
    ["Eggs collected", figures.now.eggs, figures.before.eggs],
    ["Laying rate (%)", figures.now.laying?.toFixed(1) ?? "", figures.before.laying?.toFixed(1) ?? ""],
    ["Deaths", figures.now.deaths, figures.before.deaths],
    ["Feed needed (kg)", Math.round(figures.now.feed), Math.round(figures.before.feed)],
    ["Income (Le)", figures.now.income, figures.before.income],
    ["Spending (Le)", figures.now.spending, figures.before.spending],
    ["Net profit (Le)", figures.now.net, figures.before.net],
    [],
    ["Batch", "Live birds", "Survival (%)", "Deaths in period", "Eggs in period", "Laying rate (%)"],
    ...batches.map((batch) => [batch.label, batch.alive, batch.survival, batch.periodDeaths, batch.periodEggs, batch.laying ?? ""]),
  ], `farm-analysis-${range.from}-to-${range.to}.csv`);

  const metricCards = [
    { key: "eggs", label: "Eggs collected", icon: Egg, value: formatNumber(figures.now.eggs), change: figures.changes.eggs },
    { key: "laying", label: "Laying rate", icon: Percent, value: figures.now.laying === null ? "No records" : `${figures.now.laying.toFixed(1)}%`, change: figures.changes.laying },
    { key: "deaths", label: "Deaths", icon: Skull, value: formatNumber(figures.now.deaths), change: figures.changes.deaths },
    { key: "feed", label: "Feed needed", icon: Wheat, value: figures.now.feed >= 100000 ? compactNumber(figures.now.feed) : formatNumber(Math.round(figures.now.feed)), suffix: "kg", fullValue: formatKg(figures.now.feed), change: figures.changes.feed },
    { key: "income", label: "Income", icon: Wallet, unit: "Le", value: compactNumber(figures.now.income), fullValue: formatLeones(figures.now.income), change: figures.changes.income },
    {
      key: "net", label: figures.now.net < 0 ? "Net loss" : "Net profit", icon: figures.now.net < 0 ? TrendingDown : TrendingUp,
      unit: figures.now.net < 0 ? "−Le" : "Le", value: compactNumber(Math.abs(figures.now.net)), fullValue: formatLeones(figures.now.net), change: figures.changes.net,
    },
  ];

  return (
    <div className="analysis">
      <PageActions>
        <button className="secondary-button" type="button" onClick={exportView} disabled={!records}>
          <ArrowDownToLine size={16} aria-hidden="true" />
          Export
        </button>
      </PageActions>

      {/* ----- Filters ----- */}
      <section className="analysis-filters" aria-label="Filters">
        <SearchInput label="Search batches, causes, vaccines and categories" placeholder="Search batches, causes, vaccines, categories…" value={filters.q} onChange={(value) => setFilter({ q: value })} />
        <div className="analysis-filter-group">
          <label className="filter-pill">
            <CalendarDays size={16} aria-hidden="true" />
            <span className="visually-hidden">Period</span>
            <select
              value={filters.period}
              onChange={(event) => {
                const value = event.target.value;
                setFilter({ period: value === "30d" ? "" : value, from: value === "custom" ? range.from : "", to: value === "custom" ? range.to : "" });
              }}
            >
              {PERIODS.map((period) => <option key={period.id} value={period.id}>{period.label}</option>)}
            </select>
          </label>
          {filters.period === "custom" && (
            <span className="filter-dates">
              <label><span className="visually-hidden">From</span><input type="date" value={range.from} max={range.to} onChange={(event) => setFilter({ from: event.target.value })} /></label>
              <span aria-hidden="true">–</span>
              <label><span className="visually-hidden">To</span><input type="date" value={range.to} min={range.from} onChange={(event) => setFilter({ to: event.target.value })} /></label>
            </span>
          )}
          <label className="filter-pill">
            <Feather size={16} aria-hidden="true" />
            <span className="visually-hidden">Bird type</span>
            <select value={filters.birdType} onChange={(event) => setFilter({ type: event.target.value === "all" ? "" : event.target.value, batch: "" })}>
              <option value="all">All bird types</option>
              {BIRD_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>
          <label className="filter-pill">
            <Layers size={16} aria-hidden="true" />
            <span className="visually-hidden">Batch</span>
            <select value={filters.batchId} onChange={(event) => setFilter({ batch: event.target.value === "all" ? "" : event.target.value })}>
              <option value="all">All batches</option>
              {batchOptions.map((batch) => <option key={batch.id} value={batch.id}>{batchLabel(batch)}{batch.status === "active" ? "" : " (archived)"}</option>)}
            </select>
          </label>
          {filtered && (
            <button className="filter-reset" type="button" onClick={resetFilters}>
              <RotateCcw size={14} aria-hidden="true" /> Reset
            </button>
          )}
        </div>
        <p className="analysis-filter-summary" aria-live="polite">
          Showing <strong>{describeRange(range)}</strong>
          {filters.birdType !== "all" && <> · {filters.birdType}</>}
          {filters.batchId !== "all" && <> · {batchLabel(chosenBatch)}</>}
          {batchFiltered && <> · money is for the whole farm</>}
          {query.isFetching && !loading && <> · updating…</>}
        </p>
      </section>

      {query.error && <Notice tone="error">{query.error.message}</Notice>}

      {/* ----- 1. Headline totals ----- */}
      <section className="metric-row" aria-label="Totals for the period">
        {metricCards.map(({ key, ...card }) => <MetricCard key={key} {...card} compare={compare} loading={loading} />)}
      </section>

      {/* ----- 2. Trend, by bird type, losses ----- */}
      <div className="analysis-row analysis-row-a">
        <Card
          title={<>{metric.label} <span className="card-title-note">(by {sizeWord.toLowerCase()})</span></>}
          actions={<CardSelect label="Figure to show" value={metric.id} options={METRICS} onChange={(value) => setFilter({ metric: value === "eggs" ? "" : value })} />}
        >
          {loading ? <div className="loading-skeleton chart-skeleton" aria-hidden="true" /> : (
            <LineChart
              labels={trendData.labels}
              series={[
                { key: "current", label: "This period", color: SERIES_COLORS[1], values: trendData.current },
                { key: "previous", label: "Previous period", color: SERIES_COLORS[0], values: trendData.previous },
              ]}
              formatValue={(value) => formatMetric(metric.unit, value)}
              caption={`${metric.label}, ${describeRange(range)}, against the previous period`}
              periodLabel={sizeWord}
              integer={metric.unit !== "percent"}
              maxLabels={trendData.size === "month" ? 12 : 7}
            />
          )}
        </Card>

        <Card
          title="By bird type"
          actions={<CardSelect label="Figure by bird type" value={shareMetric.id} options={SHARE_METRICS} onChange={(value) => setFilter({ share: value === "birds" ? "" : value })} />}
        >
          {loading ? <CardSkeleton /> : shares.some((item) => item.value > 0) ? (
            <DonutChart
              segments={shares}
              icon={shareMetric.id === "birds" ? Bird : shareMetric.id === "deaths" ? Skull : Wheat}
              centerLabel={shareMetric.id === "birds" ? "Live birds" : shareMetric.id === "deaths" ? "Deaths" : "Feed needed"}
              formatValue={(value) => (shareMetric.id === "feed" ? `${formatNumber(value)} kg` : formatNumber(value))}
              caption={`${shareMetric.label} by bird type`}
            />
          ) : <p className="card-empty-text">Nothing to show for this view.</p>}
        </Card>

        <Card title="Losses summary" description="Deaths by cause in the period">
          {loading ? <CardSkeleton /> : losses.total ? (
            <div className="summary-list">
              <ul>
                {losses.rows.slice(0, LIST_ROWS).map((row, index) => (
                  <li key={row.label}>
                    <span className={`summary-icon tone-${ICON_TONES[index % ICON_TONES.length]}`} aria-hidden="true"><HeartPulse size={16} /></span>
                    <span className="summary-name">{row.label}</span>
                    <strong className="summary-value">{formatNumber(row.value)}</strong>
                    <span className="summary-share">{Math.round((row.value / losses.total) * 100)}%</span>
                  </li>
                ))}
                {!losses.rows.length && <li className="summary-empty">No causes match “{filters.q}”.</li>}
              </ul>
              <p className="summary-total"><span>Total deaths</span><strong>{formatNumber(losses.total)}</strong></p>
            </div>
          ) : <p className="card-empty-text">No deaths recorded in this period.</p>}
        </Card>
      </div>

      {/* ----- 3. Batches, flock, vaccine alerts ----- */}
      <div className="analysis-row analysis-row-b">
        <Card
          title="Batch performance"
          actions={<CardSelect label="Sort batches by" value={filters.sort} options={BATCH_SORTS} onChange={(value) => setFilter({ sort: value === "alive" ? "" : value })} />}
        >
          {loading ? <CardSkeleton /> : (
            <>
              <div className="analysis-table-wrap">
                <table className="analysis-table is-batches">
                  <thead>
                    <tr><th scope="col" className="is-rank">#</th><th scope="col">Batch</th><th scope="col" className="is-number">Live birds</th><th scope="col" className="is-number">Survival</th><th scope="col" className="is-number">Laying</th></tr>
                  </thead>
                  <tbody>
                    {batches.slice(0, TABLE_ROWS).map((batch, index) => (
                      <tr key={batch.id}>
                        <td className="analysis-muted is-rank">{index + 1}</td>
                        <td>
                          <span className="analysis-batch" title={batch.label}>
                            <i style={{ background: colorForBirdType(batch.birdType) }} aria-hidden="true" />
                            <strong>{batch.birdType}</strong>
                            <span>{batch.ageWeeks} wks</span>
                          </span>
                        </td>
                        <td className="is-number">{formatNumber(batch.alive)}</td>
                        <td className="is-number">{batch.survival}%</td>
                        <td className="is-number">{batch.laying === null ? "—" : `${batch.laying}%`}</td>
                      </tr>
                    ))}
                    {!batches.length && <tr><td colSpan={5} className="analysis-table-empty">{search ? `No batches match “${filters.q}”.` : "No active batches in this view."}</td></tr>}
                  </tbody>
                </table>
              </div>
              {canRead("birds") && <ViewAll to="/birds">View all batches</ViewAll>}
            </>
          )}
        </Card>

        <Card title="Flock summary" description="As of today">
          {loading ? <CardSkeleton rows={5} /> : (
            <>
              <ul className="facts-list">
                {[
                  { icon: Layers, tone: "blue", label: "Active batches", value: formatNumber(flock.batches) },
                  { icon: Bird, tone: "green", label: "Live birds", value: formatNumber(flock.alive) },
                  { icon: Egg, tone: "violet", label: "Layers present", value: formatNumber(flock.layers) },
                  { icon: Skull, tone: "orange", label: "Deaths, all time", value: formatNumber(flock.deaths) },
                  { icon: Wheat, tone: "teal", label: "Feed needed per day", value: formatKg(flock.feedPerDay) },
                  { icon: ShieldCheck, tone: "pink", label: "Vaccines given", value: flock.vaccinesGiven === null ? "—" : `${flock.vaccinesGiven}%` },
                ].map((fact) => (
                  <li key={fact.label}>
                    <span className={`summary-icon tone-${fact.tone}`} aria-hidden="true"><fact.icon size={16} /></span>
                    <span className="facts-name">{fact.label}</span>
                    <strong>{fact.value}</strong>
                  </li>
                ))}
              </ul>
              {canRead("feeding") && <ViewAll to="/feeding">View feeding plan</ViewAll>}
            </>
          )}
        </Card>

        <Card
          className="alert-card"
          title={<><TriangleAlert size={16} aria-hidden="true" /> Vaccine alerts <span className="card-title-note">({plural(alerts.length, "item")})</span></>}
        >
          {loading ? <CardSkeleton /> : (
            <>
              <div className="analysis-table-wrap">
                <table className="analysis-table">
                  <thead><tr><th scope="col">Vaccine and batch</th><th scope="col">Due</th><th scope="col">Status</th></tr></thead>
                  <tbody>
                    {alerts.slice(0, TABLE_ROWS).map((item) => (
                      <tr key={`${item.batchId}-${item.vaccineId}`}>
                        <td className="analysis-table-name">
                          <strong title={item.name}>{item.name}</strong>
                          <span>{item.batchText}</span>
                        </td>
                        <td title={item.ageLabel}>{item.dueDate ? shortDate(item.dueDate) : "Before arrival"}</td>
                        <td>{item.status === "overdue" ? <Badge tone="danger">Overdue</Badge> : <Badge tone="warning">Due soon</Badge>}</td>
                      </tr>
                    ))}
                    {!alerts.length && <tr><td colSpan={3} className="analysis-table-empty">{search ? `No vaccines match “${filters.q}”.` : "Nothing overdue or due this week."}</td></tr>}
                  </tbody>
                </table>
              </div>
              {canRead("vaccines") && <ViewAll to="/vaccines">View all vaccines</ViewAll>}
            </>
          )}
        </Card>
      </div>

      {/* ----- 4. Profit by month, recent records, money by category ----- */}
      <div className="analysis-row analysis-row-c">
        <Card
          title="Monthly profit trend"
          description={`${yearProfit < 0 ? "Net loss" : "Net profit"} ${money(Math.abs(yearProfit))} in ${filters.year}`}
          actions={<CardSelect label="Year" value={String(filters.year)} options={years.map((year) => ({ id: String(year), label: year === currentYear ? "This year" : String(year) }))} onChange={(value) => setFilter({ year: Number(value) === currentYear ? "" : value })} />}
        >
          {yearQuery.isLoading ? <div className="loading-skeleton chart-skeleton" aria-hidden="true" /> : (
            <ProfitColumnChart data={profit} formatValue={(value) => money(value)} caption={`Profit each month in ${filters.year}`} periodLabel="Month" />
          )}
        </Card>

        <Card title="Recent records" description="Newest first, in the period">
          {loading ? <CardSkeleton rows={5} /> : recent.length ? (
            <ul className="recent-list">
              {recent.map((item, index) => {
                const look = RECENT_ICONS[item.kind];
                return (
                  <li key={`${item.kind}-${item.date}-${index}`}>
                    <span className={`summary-icon tone-${look.tone}`} aria-hidden="true"><look.icon size={16} /></span>
                    <span className="recent-text">
                      <strong>{item.title}</strong>
                      <span>{item.detail} · {shortDate(item.date)}</span>
                    </span>
                    <span className={`recent-value ${item.kind === "expenditure" ? "is-out" : item.kind === "income" ? "is-in" : ""}`.trim()}>
                      {item.amount !== undefined ? `${item.kind === "expenditure" ? "−" : "+"}${formatLeones(item.amount)}` : item.value}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : <p className="card-empty-text">{search ? `No records match “${filters.q}”.` : "No records in this period."}</p>}
        </Card>

        <Card
          title={filters.moneyKind === "income" ? "Income by category" : "Spending by category"}
          description="In the period, for the whole farm"
          actions={<CardSelect label="Money to show" value={filters.moneyKind} options={[{ id: "expenditure", label: "Spending" }, { id: "income", label: "Income" }]} onChange={(value) => setFilter({ money: value === "expenditure" ? "" : value })} />}
        >
          {loading ? <CardSkeleton /> : categoryBars.length ? (
            <>
              <RankBarChart
                bars={categoryBars}
                formatValue={(value) => formatLeones(value)}
                caption={`${filters.moneyKind === "income" ? "Income" : "Spending"} by category, ${describeRange(range)}`}
              />
              {canRead(filters.moneyKind === "income" ? "income" : "expenditure") && (
                <ViewAll to={filters.moneyKind === "income" ? "/income" : "/expenditure"}>View all {filters.moneyKind === "income" ? "income" : "spending"}</ViewAll>
              )}
            </>
          ) : <p className="card-empty-text">{search ? `No categories match “${filters.q}”.` : `No ${filters.moneyKind === "income" ? "income" : "spending"} recorded in this period.`}</p>}
        </Card>
      </div>
    </div>
  );
}
