import { Wheat } from "lucide-react";
import Module from "../../components/Module.jsx";
import QueryState from "../../components/QueryState.jsx";
import Table from "../../components/Table.jsx";
import { batchLabel, formatKg, formatNumber } from "../../lib/format.js";
import { useFeedPlan } from "./useFeedPlan.js";

const emptyPlan = { rows: [], birds: 0, total: 0, morning: 0, afternoon: 0, evening: 0 };

export default function FeedingPage() {
  const query = useFeedPlan();
  const plan = query.data ?? emptyPlan;

  return (
    <Module title="Feeding Schedule" icon={Wheat}>
      <QueryState queries={[query]} />
      <div className="feed-summary">
        <span>Total feed needed daily</span>
        <strong>{formatKg(plan.total)}</strong>
        <small>
          For {formatNumber(plan.birds)} birds in {plan.rows.length} {plan.rows.length === 1 ? "batch" : "batches"}
        </small>
      </div>

      <h3 className="section-title">Whole farm, by time of day</h3>
      <Table
        headers={["Time", "Quantity"]}
        rows={[
          { key: "morning", cells: ["Morning", formatKg(plan.morning)] },
          { key: "afternoon", cells: ["Afternoon", formatKg(plan.afternoon)] },
          { key: "evening", cells: ["Evening", formatKg(plan.evening)] },
        ]}
      />

      <h3 className="section-title">By batch</h3>
      <Table
        headers={["Batch", "Age", "Birds", "Per bird", "Daily total", "Morning", "Afternoon", "Evening"]}
        empty="Register birds to calculate feed."
        rows={plan.rows.map((row) => ({
          key: row.batch.id,
          cells: [
            batchLabel(row.batch),
            `${row.batch.ageWeeks} weeks`,
            formatNumber(row.batch.alive),
            `${row.gramsPerBird} g`,
            formatKg(row.total),
            formatKg(row.morning),
            formatKg(row.afternoon),
            formatKg(row.evening),
          ],
        }))}
      />
    </Module>
  );
}
