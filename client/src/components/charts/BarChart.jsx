// Horizontal bars.  bars: [{ label, value, displayValue?, detail?, status? }]
//   maxValue  fixes the scale (e.g. 100 for percentages); otherwise the largest bar fills the row
//   tone      "good" | "warning" | "danger" for every bar; otherwise each bar's own status is used
export default function BarChart({ bars, maxValue, suffix = "", tone }) {
  const maximum = maxValue ?? Math.max(...bars.map((bar) => Number(bar.value)), 1);

  return (
    <div className="bar-chart">
      {bars.map((bar, index) => {
        const value = Number(bar.value);
        const width = maximum ? Math.min((value / maximum) * 100, 100) : 0;
        const status = tone ?? bar.status ?? "good";
        const displayValue = bar.displayValue ?? `${value}${suffix}`;
        return (
          <div className="bar-row" key={`${index}-${bar.label}`}>
            <div className="bar-label">
              <span>{bar.label}</span>
              <strong>{displayValue}</strong>
            </div>
            <div className="bar-track" role="img" aria-label={`${bar.label}: ${displayValue}`}>
              <span className={`bar-fill ${status}`} style={{ width: `${width}%` }} />
            </div>
            {bar.detail && <small>{bar.detail}</small>}
          </div>
        );
      })}
    </div>
  );
}
