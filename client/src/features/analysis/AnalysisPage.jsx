// Analysis: the farm's key figures with a good / needs attention / risk
// status, then charts of laying rate, birds, losses and money. Figures come
// from the server (GET /api/analysis). Money appears only when the server
// sends it for this person.
import Card from "../../components/Card.jsx";
import BarChart from "../../components/charts/BarChart.jsx";
import Notice from "../../components/Notice.jsx";
import { formatLeones, formatNumber, ordinal, shortDate } from "../../lib/format.js";
import { colorForBirdType } from "../birds/birdTypes.js";
import AnalysisCards, { FINANCE_KEYS } from "./AnalysisCards.jsx";
import { useAnalysis } from "./useAnalysis.js";

// Income or expenditure types, already sorted largest first by the server.
const rankedMoney = (categories, color) =>
  categories.slice(0, 6).map((item, index) => ({ ...item, displayValue: formatLeones(item.value), detail: `${ordinal(index + 1)} largest`, color }));

function ChartCard({ title, description, loading, isEmpty, empty, children }) {
  return (
    <Card title={title} description={description}>
      {loading ? (
        <div className="skeleton-stack" aria-hidden="true"><span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" /></div>
      ) : isEmpty ? (
        <p className="card-empty-text">{empty}</p>
      ) : children}
    </Card>
  );
}

const PLACEHOLDER_CARDS = ["eggProduction", "mortalityRate", "vaccines", "feed"].map((key) => ({ key, label: "Loading", value: 0, unit: "", status: "good", note: "" }));

export default function AnalysisPage() {
  const query = useAnalysis();
  const analysis = query.data;
  const loading = query.isLoading;
  const cards = analysis?.cards ?? PLACEHOLDER_CARDS;
  const farmCards = cards.filter((card) => !FINANCE_KEYS.has(card.key));
  const moneyCards = cards.filter((card) => FINANCE_KEYS.has(card.key));
  const showMoney = moneyCards.length > 0;

  return (
    <div className="page-stack">
      {query.error && <Notice tone="error">{query.error.message}</Notice>}

      <AnalysisCards cards={farmCards} loading={loading} label="Flock figures" />
      {showMoney && (
        <section className="page-section" aria-labelledby="analysis-money">
          <h2 className="section-label" id="analysis-money">Money, all time</h2>
          <AnalysisCards cards={moneyCards} loading={loading} label="Money figures" className="stat-grid-3" />
        </section>
      )}

      <div className="chart-cards">
        <ChartCard
          title="Laying rate" description="The last 7 days with egg records. 80% or more is good."
          loading={loading} isEmpty={!analysis?.eggDays.length} empty="No egg records yet."
        >
          <BarChart
            maxValue={100}
            suffix="%"
            bars={(analysis?.eggDays ?? []).map((day) => ({
              label: shortDate(day.date),
              value: day.percent,
              status: day.status,
              detail: `${formatNumber(day.eggs)} eggs from ${formatNumber(day.layers)} layers`,
            }))}
          />
        </ChartCard>
        <ChartCard title="Birds alive by type" description="Across active batches." loading={loading} isEmpty={!analysis?.birdsByType.length} empty="No batches registered yet.">
          <BarChart bars={(analysis?.birdsByType ?? []).map((item) => ({ ...item, displayValue: formatNumber(item.value), color: colorForBirdType(item.label) }))} />
        </ChartCard>
        <ChartCard title="Deaths by cause" description="All recorded losses." loading={loading} isEmpty={!analysis?.deathsByCause.length} empty="No deaths recorded.">
          <BarChart tone="danger" bars={(analysis?.deathsByCause ?? []).slice(0, 6).map((item) => ({ ...item, displayValue: formatNumber(item.value) }))} />
        </ChartCard>
        {showMoney && (
          <>
            <ChartCard title="Income by type" description="Largest first, all time." loading={loading} isEmpty={!analysis?.incomeByCategory.length} empty="No income recorded yet.">
              <BarChart bars={rankedMoney(analysis?.incomeByCategory ?? [], "var(--brand-500)")} />
            </ChartCard>
            <ChartCard title="Spending by type" description="Largest first, all time." loading={loading} isEmpty={!analysis?.expenditureByCategory.length} empty="No spending recorded yet.">
              <BarChart bars={rankedMoney(analysis?.expenditureByCategory ?? [], "var(--amber-500)")} />
            </ChartCard>
          </>
        )}
      </div>
    </div>
  );
}
