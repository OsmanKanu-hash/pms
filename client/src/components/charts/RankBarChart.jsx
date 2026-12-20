// Ranked amounts as horizontal bars on one scale, largest first, each in its
// own colour: the name and amount on one line, the bar under them.
//   bars         [{ key, label, value, color }]  already sorted
//   formatValue  text at the end of each bar and in the table
//   caption      names the chart for screen readers, who also get a table
export default function RankBarChart({ bars, formatValue = (value) => value.toLocaleString(), caption, top }) {
  const largest = top ?? Math.max(0, ...bars.map((bar) => bar.value));
  return (
    <figure className="rank-chart">
      <ul className="rank-chart-rows" aria-hidden="true">
        {bars.map((bar) => {
          const width = largest ? Math.max((bar.value / largest) * 100, 1) : 0;
          return (
            <li key={bar.key} title={`${bar.label}: ${formatValue(bar.value)}`}>
              <span className="rank-chart-label">{bar.label}</span>
              <span className="rank-chart-value">{formatValue(bar.value)}</span>
              <span className="rank-chart-track">
                <span className="rank-chart-bar" style={{ width: `${width}%`, background: bar.color }} />
              </span>
            </li>
          );
        })}
      </ul>
      <div className="visually-hidden">
        <table>
          {caption && <caption>{caption}</caption>}
          <thead><tr><th scope="col">Name</th><th scope="col">Amount</th></tr></thead>
          <tbody>
            {bars.map((bar) => <tr key={bar.key}><th scope="row">{bar.label}</th><td>{formatValue(bar.value)}</td></tr>)}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
