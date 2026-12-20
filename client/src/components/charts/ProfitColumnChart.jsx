// One column per period for a figure that can fall below zero, e.g. profit
// each month: green above the line, red below it.
//   data         [{ label, axisLabel, value | null, income?, spending? }]
//                null = the period has not come yet (no column)
//   formatValue  turns a value into text for the axis, tooltip and table
//   caption      names the chart; screen readers also get every value as a table
//   periodLabel  heading of the first column in that table ("Month")
// Pointing at a column (or focusing the chart and pressing the arrow keys)
// shows its value, and income and spending when given.
import { useState } from "react";
import { axisNumber, niceScale } from "./scale.js";

export default function ProfitColumnChart({ data, formatValue = (value) => value.toLocaleString(), caption, periodLabel = "Period" }) {
  const [active, setActive] = useState(null);
  const values = data.map((item) => item.value).filter((value) => value !== null);
  const up = niceScale(Math.max(0, ...values));
  const lowest = Math.min(0, ...values);
  // Below zero uses the same step as above, so the grid stays even.
  const step = up.ticks[1] ?? up.top;
  const bottom = lowest < 0 ? Math.ceil(-lowest / step) * step : 0;
  const span = up.top + bottom;
  const ticks = [...Array.from({ length: Math.round(bottom / step) }, (_, index) => -(index + 1) * step).reverse(), ...up.ticks];
  const yPercent = (value) => ((value + bottom) / span) * 100; // from the bottom
  const zero = yPercent(0);
  const point = active === null ? null : data[active];

  const onKeyDown = (event) => {
    const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive((current) => {
      const start = current ?? (moves[event.key] > 0 ? -1 : data.length);
      return Math.min(data.length - 1, Math.max(0, start + moves[event.key]));
    });
  };

  return (
    <figure className="profit-chart">
      <div
        className="profit-chart-plot"
        tabIndex={0}
        role="group"
        aria-label={`${caption}. Use the left and right arrow keys to read each column.`}
        onFocus={() => setActive((current) => current ?? data.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
        onPointerLeave={() => setActive(null)}
      >
        {ticks.map((tick) => (
          <span key={tick} className={`chart-tick ${tick === 0 ? "is-zero" : ""}`.trim()} style={{ bottom: `${yPercent(tick)}%` }} aria-hidden="true">
            <span>{axisNumber(tick, Math.max(up.top, bottom))}</span>
          </span>
        ))}
        <div className="profit-chart-columns">
          {data.map((item, index) => {
            const value = item.value;
            const height = value === null ? 0 : (Math.abs(value) / span) * 100;
            return (
              <div key={`${item.label}-${index}`} className={`profit-chart-slot ${active === index ? "is-active" : ""}`.trim()} onPointerEnter={() => setActive(index)}>
                {value !== null && value !== 0 && (
                  <span
                    className={`profit-chart-bar ${value < 0 ? "is-negative" : ""}`.trim()}
                    style={value < 0 ? { top: `${100 - zero}%`, height: `${height}%` } : { bottom: `${zero}%`, height: `${height}%` }}
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
        <div
          className={`chart-tooltip ${point ? "is-visible" : ""} ${active !== null && active > data.length * 0.6 ? "is-left" : ""}`.trim()}
          style={point ? { left: `${((active + 0.5) / data.length) * 100}%` } : undefined}
          role="status"
        >
          {point && (
            <>
              <strong>{point.value === null ? "Not yet" : formatValue(point.value)}</strong>
              <span>{point.label}</span>
              {point.value !== null && point.income !== undefined && <span>Income {formatValue(point.income)} · Spending {formatValue(point.spending)}</span>}
            </>
          )}
        </div>
      </div>
      <div className="profit-chart-labels" aria-hidden="true">
        {data.map((item, index) => <span key={`${item.label}-${index}`}>{item.axisLabel}</span>)}
      </div>
      <div className="visually-hidden">
        <table>
          {caption && <caption>{caption}</caption>}
          <thead><tr><th scope="col">{periodLabel}</th><th scope="col">Value</th></tr></thead>
          <tbody>
            {data.map((item, index) => (
              <tr key={`${item.label}-${index}`}><th scope="row">{item.label}</th><td>{item.value === null ? "Not yet" : formatValue(item.value)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
