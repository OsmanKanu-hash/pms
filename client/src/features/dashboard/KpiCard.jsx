// One headline total on the dashboard: an icon tile and label, then the total.
// Every total shares the same deep green card, so the row reads as one set.
//   value     the total as text; unit is shown small before it (e.g. "Le"),
//             suffix small after it (e.g. "kg")
//   fullValue the exact total, when value is rounded (e.g. "Le 1,204,500" for "1.2M")
//   textValue true when value is words ("Not recorded"), shown smaller
export default function KpiCard({ label, icon: Icon, value, unit, suffix, fullValue, textValue = false, loading = false }) {
  return (
    <article className="kpi-card">
      <span className="kpi-card-head">
        <span className="kpi-card-icon" aria-hidden="true"><Icon size={20} /></span>
        <span className="kpi-card-label">{label}</span>
      </span>
      {loading ? (
        <>
          <span className="loading-skeleton kpi-card-skeleton" aria-hidden="true" />
          <span className="visually-hidden">Loading</span>
        </>
      ) : (
        <strong className={`kpi-card-value ${textValue ? "is-text" : ""}`.trim()} title={fullValue}>
          {unit && <span className="kpi-card-unit">{unit}</span>}
          {value}
          {suffix && <span className="kpi-card-unit">{suffix}</span>}
          {fullValue && <span className="visually-hidden"> ({fullValue})</span>}
        </strong>
      )}
    </article>
  );
}
