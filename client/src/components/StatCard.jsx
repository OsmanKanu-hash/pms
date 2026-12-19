// One headline figure: a label, the value, and a short line of context.
// tone tints the icon: "neutral" | "brand" | "success" | "warning" | "danger" | "info".
// textValue sets a smaller size for a value that is a word or phrase rather than a number.
// unit is shown small before the value, e.g. unit="Le" for money.
//
//   <StatCard label="Alive now" value="784" hint="98% survival" icon={HeartPulse} tone="success" />
export default function StatCard({ label, value, hint, icon: Icon, tone = "neutral", loading = false, textValue = false, unit }) {
  return (
    <article className="stat-card">
      <div className="stat-card-top">
        <span className="stat-card-label">{label}</span>
        {Icon && (
          <span className={`stat-card-icon tone-${tone}`} aria-hidden="true">
            <Icon size={16} />
          </span>
        )}
      </div>
      {loading ? (
        <>
          <span className="loading-skeleton stat-card-value-skeleton" aria-hidden="true" />
          <span className="visually-hidden">Loading</span>
        </>
      ) : (
        <strong className={`stat-card-value ${textValue ? "stat-card-value-text" : ""}`.trim()}>{unit && <span className="stat-card-unit">{unit}</span>}{value ?? "–"}</strong>
      )}
      {hint && !loading && <span className="stat-card-hint">{hint}</span>}
    </article>
  );
}
