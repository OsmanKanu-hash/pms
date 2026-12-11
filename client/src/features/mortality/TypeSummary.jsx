import { BIRD_TYPES } from "@shared/permissions.js";
import { formatNumber } from "../../lib/format.js";

// One tile per bird type showing how many are still alive.
export default function TypeSummary({ byType }) {
  return (
    <div className="type-summary">
      {BIRD_TYPES.map((type) => (
        <article key={type}>
          <span>{type} available</span>
          <strong>{formatNumber(byType[type])}</strong>
        </article>
      ))}
    </div>
  );
}
