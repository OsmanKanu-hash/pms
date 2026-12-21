// Vertical columns for totals over time, e.g. eggs collected each month.
//   data         [{ label, axisLabel?, shortLabel?, value | null, highlight? }]  null = no records,
//                shown as a short dashed stub so a missing period stands out
//                label names the period in tooltips and the table; axisLabel is
//                shown under the column (e.g. "Jan"), shortLabel on phones ("J")
//   formatValue  turns a value into text for the axis, tooltips and the table
//   caption      names the chart; screen readers get the figures as a table
// The scale always starts at zero and rises to a round number above the
// largest value, so columns can be compared by height.
const TICK_COUNT = 4;

function niceStep(max) {
  const raw = max / TICK_COUNT;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const scaled = raw / magnitude;
  const nice = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
  return nice * magnitude;
}

export default function ColumnChart({ data, formatValue = String, caption, valueLabel = "Value" }) {
  const largest = Math.max(1, ...data.map((item) => Number(item.value) || 0));
  const step = niceStep(largest);
  const top = Math.ceil(largest / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);

  return (
    <figure className="column-chart" style={{ "--column-count": data.length }}>
      <div className="column-chart-plot" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} className="column-chart-tick" style={{ bottom: `${(tick / top) * 100}%` }}>
            <span>{formatValue(tick)}</span>
          </span>
        ))}
        <div className="column-chart-columns">
          {data.map((item) => {
            const height = item.value === null ? 0 : (Number(item.value) / top) * 100;
            return (
              <div key={item.label} className={`column-chart-col ${item.highlight ? "is-highlight" : ""}`.trim()}>
                {item.value === null && <span className="column-chart-missing" title={`${item.label}: no records`} />}
                {item.value !== null && (
                  <>
                    <span className="column-chart-bar" style={{ height: `${height}%` }} />
                    <span className="column-chart-tip" style={{ bottom: `${height}%` }}>
                      {item.label}: {formatValue(item.value)}
                    </span>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <div className="column-chart-labels" aria-hidden="true">
        {data.map((item) => (
          <span key={item.label} className={item.highlight ? "is-highlight" : undefined}>
            <span className="column-chart-label-long">{item.axisLabel ?? item.label}</span>
            <span className="column-chart-label-short">{item.shortLabel ?? item.label}</span>
          </span>
        ))}
      </div>
      <table className="visually-hidden">
        {caption && <caption>{caption}</caption>}
        <thead><tr><th scope="col">Period</th><th scope="col">{valueLabel}</th></tr></thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.label}><th scope="row">{item.label}</th><td>{item.value === null ? "No records" : formatValue(item.value)}</td></tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
