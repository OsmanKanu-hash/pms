// The four summary tiles shown above every page.
import Metric from "../components/Metric.jsx";
import { useFarmSummary } from "../features/birds/useBatches.js";

export default function MetricsBar() {
  const totals = useFarmSummary().data ?? {};

  return (
    <section className="metrics" aria-label="Farm summary">
      <Metric label="Registered birds" value={totals.registered} />
      <Metric label="Deaths recorded" value={totals.deaths} />
      <Metric label="Birds available" value={totals.available} tone="good" />
      <Metric label="Layers present" value={totals.layersPresent} />
    </section>
  );
}
