// Two columns side by side for each period, e.g. income and expenses each
// month, with the difference between them written under the period's name.
// Uses the .column-chart styles, so it sits alongside ColumnChart.
//   data         [{ label, axisLabel?, shortLabel?, values: [first, second], highlight? }]
//                a value of null means no records; label names the period in
//                tooltips and the table, axisLabel is shown under the pair
//                ("Jan"), shortLabel on phones ("J")
//   series       [{ label, className }] for the two columns, in order; className
//                gives each its colour (see .paired-chart in components.css)
//   formatValue  turns a value into text for the axis, tooltips and the table
//   formatDifference  turns first minus second into text under each pair ("+1.3M")
//   caption      names the chart; screen readers get the figures as a table
// The scale starts at zero and rises to a round number above the largest value.
const TICK_COUNT = 4;

function niceStep(max) {
  const raw = max / TICK_COUNT;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const scaled = raw / magnitude;
  const nice = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
  return nice * magnitude;
}

export default function PairedColumnChart({ data, series, formatValue = String, formatDifference, caption }) {
  const largest = Math.max(1, ...data.flatMap((item) => item.values.map((value) => Number(value) || 0)));
  const step = niceStep(largest);
  const top = Math.ceil(largest / step) * step;
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  const difference = (item) => (item.values.every((value) => value === null) ? null : (Number(item.values[0]) || 0) - (Number(item.values[1]) || 0));
  const valueText = (value) => (value === null ? "no records" : formatValue(value));

  return (
    <figure className="column-chart paired-chart" style={{ "--column-count": data.length }}>
      <ul className="paired-chart-legend" aria-hidden="true">
        {series.map((item) => (
          <li key={item.label} className={item.className}><i />{item.label}</li>
        ))}
      </ul>
      <div className="column-chart-plot" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} className="column-chart-tick" style={{ bottom: `${(tick / top) * 100}%` }}>
            <span>{formatValue(tick)}</span>
          </span>
        ))}
        <div className="column-chart-columns">
          {data.map((item) => {
            const tallest = Math.max(...item.values.map((value) => Number(value) || 0));
            const net = difference(item);
            return (
              <div key={item.label} className={`column-chart-col ${item.highlight ? "is-highlight" : ""}`.trim()}>
                {item.values.map((value, index) => (
                  value === null
                    ? <span key={series[index].label} className="column-chart-missing" />
                    : <span key={series[index].label} className={`paired-chart-bar ${series[index].className}`} style={{ height: `${(Number(value) / top) * 100}%` }} />
                ))}
                <span className="column-chart-tip" style={{ bottom: `${(tallest / top) * 100}%` }}>
                  {item.label}: {series.map((entry, index) => `${entry.label.toLowerCase()} ${valueText(item.values[index])}`).join(", ")}
                  {net !== null && formatDifference ? `, net ${formatDifference(net)}` : ""}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="column-chart-labels" aria-hidden="true">
        {data.map((item) => {
          const net = difference(item);
          return (
            <span key={item.label} className={item.highlight ? "is-highlight" : undefined}>
              <span className="column-chart-label-long">{item.axisLabel ?? item.label}</span>
              <span className="column-chart-label-short">{item.shortLabel ?? item.label}</span>
              {formatDifference && (
                <span className={`paired-chart-net ${net === null ? "" : net < 0 ? "is-negative" : "is-positive"}`.trim()}>
                  {net === null ? "–" : formatDifference(net)}
                </span>
              )}
            </span>
          );
        })}
      </div>
      <table className="visually-hidden">
        {caption && <caption>{caption}</caption>}
        <thead>
          <tr>
            <th scope="col">Period</th>
            {series.map((item) => <th key={item.label} scope="col">{item.label}</th>)}
            {formatDifference && <th scope="col">Difference</th>}
          </tr>
        </thead>
        <tbody>
          {data.map((item) => {
            const net = difference(item);
            return (
              <tr key={item.label}>
                <th scope="row">{item.label}</th>
                {item.values.map((value, index) => <td key={series[index].label}>{value === null ? "No records" : formatValue(value)}</td>)}
                {formatDifference && <td>{net === null ? "No records" : formatDifference(net)}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </figure>
  );
}
