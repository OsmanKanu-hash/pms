import { BarChart3 } from "lucide-react";
import BarChart from "../../components/charts/BarChart.jsx";
import ChartPanel from "../../components/charts/ChartPanel.jsx";
import Module from "../../components/Module.jsx";
import QueryState from "../../components/QueryState.jsx";
import { formatLeones, formatNumber, ordinal, shortDate } from "../../lib/format.js";
import AnalysisCards from "./AnalysisCards.jsx";
import { useAnalysis } from "./useAnalysis.js";

// Income or expenditure categories, already sorted largest first by the server.
const rankedMoney = (categories) =>
  categories.map((item, index) => ({ ...item, displayValue: formatLeones(item.value), detail: `${ordinal(index + 1)} highest` }));

export default function AnalysisPage() {
  const query = useAnalysis();
  const analysis = query.data;

  return (
    <Module title="Data Analysis" icon={BarChart3}>
      <QueryState queries={[query]} />
      {analysis && (
        <>
          <AnalysisCards cards={analysis.cards} />
          <div className="chart-grid">
            <ChartPanel title="Egg Production Percentage (last 7 days recorded)" isEmpty={!analysis.eggDays.length} empty="No egg production records yet.">
              <BarChart
                maxValue={100}
                suffix="%"
                bars={analysis.eggDays.map((day) => ({
                  label: shortDate(day.date),
                  value: day.percent,
                  status: day.status,
                  detail: `${formatNumber(day.eggs)} eggs from ${formatNumber(day.layers)} layers`,
                }))}
              />
            </ChartPanel>
            <ChartPanel title="Birds Alive by Type" isEmpty={!analysis.birdsByType.length} empty="No bird batches registered yet.">
              <BarChart bars={analysis.birdsByType} />
            </ChartPanel>
            <ChartPanel title="Mortality by Cause" isEmpty={!analysis.deathsByCause.length} empty="No mortality records yet.">
              <BarChart bars={analysis.deathsByCause} tone="danger" />
            </ChartPanel>
            <ChartPanel title="Income Types Ranked by Amount" isEmpty={!analysis.incomeByCategory.length} empty="No income records yet.">
              <BarChart bars={rankedMoney(analysis.incomeByCategory)} tone="good" />
            </ChartPanel>
            <ChartPanel title="Expenditure Types Ranked by Amount" isEmpty={!analysis.expenditureByCategory.length} empty="No expenditure records yet.">
              <BarChart bars={rankedMoney(analysis.expenditureByCategory)} tone="warning" />
            </ChartPanel>
          </div>
        </>
      )}
    </Module>
  );
}
