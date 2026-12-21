// One headline total in the dashboard's deep green card, for the row of totals
// at the top of a record page (Birds, Eggs). Uses the .metric-card styles.
//   label      what the total is ("Live birds")
//   value      the total as text; textValue true when it is words ("Not recorded")
//   hint       one line under it ("95.5% of all birds registered")
//   icon       a lucide icon, shown in the top corner
export default function HeadlineCard({ label, icon: Icon, value, hint, textValue = false, loading = false }) {
  return (
    <article className="metric-card">
      <div className="metric-card-text">
        <span className="metric-card-label">{label}</span>
        {loading
          ? <span className="loading-skeleton metric-card-skeleton" aria-hidden="true" />
          : <strong className={`metric-card-value ${textValue ? "is-text" : ""}`.trim()}>{value}</strong>}
        <span className="metric-card-change">{loading ? <span className="visually-hidden">Loading</span> : hint}</span>
      </div>
      <span className="metric-card-icon" aria-hidden="true"><Icon size={26} strokeWidth={1.7} /></span>
    </article>
  );
}
