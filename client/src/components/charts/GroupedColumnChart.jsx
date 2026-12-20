// Two or more series side by side for each period, e.g. income and spending each month.
//   series       [{ key, label, color, total? }]  in a fixed order; colour follows the series;
//                total is optional text shown beside the name in the legend ("Le 3M")
//   data         [{ label, axisLabel, shortLabel?, values: { [key]: number | null }, partial? }]
//                null = the period has not happened yet (nothing is drawn); partial marks
//                an unfinished period (this month so far), drawn lighter
//   maxLabels    most labels under the axis (the first and last always show)
//   formatValue  turns a value into text for the tooltip and the table
//   caption      names the chart; screen readers also get every value as a table
// Pointing at a period (or focusing the chart and pressing the arrow keys)
// shows every series for that period.
import { useState } from "react";
import { axisNumber, labelIndexes, niceScale } from "./scale.js";

export default function GroupedColumnChart({ series, data, formatValue = (value) => value.toLocaleString(), caption, periodLabel = "Period", maxLabels = 12 }) {
  const [active, setActive] = useState(null);
  const largest = Math.max(0, ...data.flatMap((item) => series.map((entry) => Number(item.values[entry.key]) || 0)));
  const { top, ticks } = niceScale(largest);
  const shown = labelIndexes(data.length, maxLabels);

  const onKeyDown = (event) => {
    const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive((current) => {
      const start = current ?? (moves[event.key] > 0 ? -1 : data.length);
      return Math.min(data.length - 1, Math.max(0, start + moves[event.key]));
    });
  };

  const point = active === null ? null : data[active];
  const leftPercent = active === null ? 0 : ((active + 0.5) / data.length) * 100;

  return (
    <figure className="grouped-chart">
      <ul className="chart-legend">
        {series.map((entry) => (
          <li key={entry.key}>
            <span className="chart-legend-swatch" style={{ background: entry.color }} aria-hidden="true" />
            {entry.label}
            {entry.total && <strong>{entry.total}</strong>}
          </li>
        ))}
      </ul>
      <div
        className="grouped-chart-plot"
        tabIndex={0}
        role="group"
        aria-label={`${caption}. Use the left and right arrow keys to read each period.`}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((current) => current ?? data.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      >
        {ticks.map((tick) => (
          <span key={tick} className="chart-tick" style={{ bottom: `${(tick / top) * 100}%` }} aria-hidden="true">
            <span>{axisNumber(tick, top)}</span>
          </span>
        ))}
        <div className="grouped-chart-groups" aria-hidden="true">
          {data.map((item, index) => (
            <div
              key={item.label}
              className={["grouped-chart-group", active === index && "is-active", item.partial && "is-partial"].filter(Boolean).join(" ")}
              onPointerEnter={() => setActive(index)}
            >
              {series.map((entry) => {
                const value = item.values[entry.key];
                if (value === null || value === undefined) return <span key={entry.key} className="grouped-chart-bar is-empty" />;
                return <span key={entry.key} className="grouped-chart-bar" style={{ height: `${(value / top) * 100}%`, background: entry.color }} />;
              })}
            </div>
          ))}
        </div>
        <div className={`chart-tooltip ${point ? "is-visible" : ""} ${leftPercent > 60 ? "is-left" : ""}`.trim()} style={point ? { left: `${leftPercent}%` } : undefined} role="status">
          {point && (
            <>
              <span>{point.label}</span>
              {series.map((entry) => (
                <span key={entry.key} className="chart-tooltip-row">
                  <span className="chart-tooltip-key" style={{ background: entry.color }} />
                  <strong>{point.values[entry.key] === null ? "–" : formatValue(point.values[entry.key])}</strong>
                  <span>{entry.label}</span>
                </span>
              ))}
            </>
          )}
        </div>
      </div>
      <div className="grouped-chart-labels" style={{ "--group-count": data.length }} aria-hidden="true">
        {data.map((item, index) => (
          <span key={item.label}>
            {shown.has(index) && (
              <>
                <span className="chart-label-long">{item.axisLabel ?? item.label}</span>
                <span className="chart-label-short">{item.shortLabel ?? item.axisLabel ?? item.label}</span>
              </>
            )}
          </span>
        ))}
      </div>
      <div className="visually-hidden">
        <table>
          {caption && <caption>{caption}</caption>}
          <thead>
            <tr><th scope="col">{periodLabel}</th>{series.map((entry) => <th key={entry.key} scope="col">{entry.label}</th>)}</tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.label}>
                <th scope="row">{item.label}</th>
                {series.map((entry) => <td key={entry.key}>{item.values[entry.key] === null ? "–" : formatValue(item.values[entry.key])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
