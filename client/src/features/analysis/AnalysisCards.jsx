import { formatKg, formatLeones } from "../../lib/format.js";

function formatValue(card) {
  if (card.value === null) return "No records";
  if (card.unit === "percent") return `${card.value}%`;
  if (card.unit === "kg") return formatKg(card.value);
  if (card.unit === "leones") return formatLeones(card.value);
  return String(card.value);
}

// The status cards at the top of the Analysis page.
// cards: [{ key, label, value, unit, note, status: "good" | "warning" | "danger" }]
export default function AnalysisCards({ cards }) {
  return (
    <div className="analysis-cards">
      {cards.map((card) => (
        <article className={`analysis-card ${card.status}`} key={card.key}>
          <span>{card.label}</span>
          <strong>{formatValue(card)}</strong>
          <p>{card.note}</p>
        </article>
      ))}
    </div>
  );
}
