// Feeding: how much feed the farm needs today, each batch's share of it, and
// how the day's feed splits across feeding times. Figures are calculated by
// the server from each batch's bird type and age; nothing is entered here.
// Same layout as the Birds page.
import { Bird, CalendarRange, Scale, Wheat } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import Card from "../../components/Card.jsx";
import BarChart from "../../components/charts/BarChart.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Notice from "../../components/Notice.jsx";
import StatCard from "../../components/StatCard.jsx";
import Table from "../../components/Table.jsx";
import { formatKg, formatNumber } from "../../lib/format.js";
import BatchCell from "../birds/BatchCell.jsx";
import { useFeedPlan } from "./useFeedPlan.js";

const emptyPlan = { rows: [], birds: 0, total: 0, morning: 0, afternoon: 0, evening: 0 };
const FEEDING_TIMES = [
  { key: "morning", label: "Morning" },
  { key: "afternoon", label: "Afternoon" },
  { key: "evening", label: "Evening" },
];

export default function FeedingPage() {
  const canRegister = useAuth().canWrite("birds");
  const query = useFeedPlan();
  const plan = query.data ?? emptyPlan;
  const loading = query.isLoading;
  const batchCount = plan.rows.length;
  const gramsPerBird = plan.birds ? Math.round((plan.total * 1000) / plan.birds) : 0;

  return (
    <div className="page-stack">
      {query.error && <Notice tone="error">{query.error.message}</Notice>}

      <section className="stat-grid" aria-label="Feed totals">
        <StatCard
          label="Feed needed today" icon={Wheat} tone="brand" loading={loading}
          value={formatKg(plan.total)}
          hint={`For ${batchCount} ${batchCount === 1 ? "batch" : "batches"}`}
        />
        <StatCard
          label="Feed for 7 days" icon={CalendarRange} tone="info" loading={loading}
          value={formatKg(plan.total * 7)}
          hint="At today's amounts"
        />
        <StatCard
          label="Birds being fed" icon={Bird} loading={loading}
          value={formatNumber(plan.birds)}
          hint="Alive in active batches"
        />
        <StatCard
          label="Average per bird" icon={Scale} tone="warning" loading={loading}
          value={`${formatNumber(gramsPerBird)} g`}
          hint="Each day, across all batches"
        />
      </section>

      <div className="split-layout">
        <Card flush title="Feed by batch" description="Each batch's daily feed, worked out from its bird type and age.">
          <Table
            caption="Feed by batch"
            headers={["Batch", "Age", "Birds", "Per bird", "Daily total", "Morning", "Afternoon", "Evening"]}
            numericColumns={[1, 2, 3, 4, 5, 6, 7]}
            loading={loading}
            stackOnMobile
            empty={
              <EmptyState
                icon={Wheat}
                title="No birds to feed"
                description="Feed is worked out for every batch that has birds alive."
                action={canRegister && <Link className="primary-button" to="/birds">Go to Birds</Link>}
              />
            }
            rows={plan.rows.map((row) => ({
              key: row.batch.id,
              cells: [
                <BatchCell key="batch" batch={row.batch} />,
                `${row.batch.ageWeeks} ${row.batch.ageWeeks === 1 ? "week" : "weeks"}`,
                formatNumber(row.batch.alive),
                `${row.gramsPerBird} g`,
                <strong key="total" className="cell-strong">{formatKg(row.total)}</strong>,
                formatKg(row.morning),
                formatKg(row.afternoon),
                formatKg(row.evening),
              ],
            }))}
          />
        </Card>

        <Card title="By feeding time" description="The whole farm's feed for today.">
          {loading ? (
            <div className="skeleton-stack" aria-hidden="true">
              <span className="loading-skeleton" /><span className="loading-skeleton" /><span className="loading-skeleton" />
            </div>
          ) : plan.total > 0 ? (
            <BarChart
              maxValue={plan.total}
              bars={FEEDING_TIMES.map((time) => ({
                label: time.label,
                value: plan[time.key],
                displayValue: formatKg(plan[time.key]),
                detail: `${Math.round((plan[time.key] / plan.total) * 100)}% of the day's feed`,
              }))}
            />
          ) : (
            <p className="card-empty-text">No feed needed today.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
