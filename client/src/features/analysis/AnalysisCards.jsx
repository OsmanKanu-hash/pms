// The figure cards at the top of the Analysis page, from the server's
// cards: [{ key, label, value, unit, note, status: "good" | "warning" | "danger" }].
// The status sets the colour; the note says the same thing in words.
import { Egg, Receipt, ShieldCheck, Skull, TrendingDown, TrendingUp, Wallet, Wheat } from "lucide-react";
import StatCard from "../../components/StatCard.jsx";
import { formatAmount, formatKg } from "../../lib/format.js";

const ICONS = { eggProduction: Egg, mortalityRate: Skull, vaccines: ShieldCheck, feed: Wheat, income: Wallet, expenditure: Receipt };
const TONES = { good: "brand", warning: "warning", danger: "danger" };
export const FINANCE_KEYS = new Set(["income", "expenditure", "netProfit"]);

function display(card) {
  if (card.value === null) return { value: "No records", textValue: true };
  if (card.unit === "percent") return { value: `${card.value}%` };
  if (card.unit === "kg") return { value: formatKg(card.value) };
  if (card.unit === "leones") return { value: formatAmount(card.value), unit: "Le" };
  return { value: String(card.value) };
}

export default function AnalysisCards({ cards, loading, label, className = "" }) {
  return (
    <section className={`stat-grid ${className}`.trim()} aria-label={label}>
      {cards.map((card) => {
        const icon = card.key === "netProfit" ? (card.status === "danger" ? TrendingDown : TrendingUp) : ICONS[card.key];
        return (
          <StatCard key={card.key} label={card.label} icon={icon} tone={TONES[card.status] ?? "neutral"} loading={loading} hint={card.note} {...display(card)} />
        );
      })}
    </section>
  );
}
