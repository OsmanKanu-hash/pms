import { formatNumber } from "../lib/format.js";

// One summary tile: a label and a number.
export default function Metric({ label, value, tone }) {
  return (
    <article className={tone === "good" ? "metric good" : "metric"}>
      <span>{label}</span>
      {/* A dash while the figure is still loading, so it is not mistaken for zero. */}
      <strong>{value === undefined ? "–" : formatNumber(value)}</strong>
    </article>
  );
}
