// Several series over the same periods as smooth lines, e.g. this period
// against the one before. The first series gets a soft fill under its line.
//   labels       [{ label, axisLabel }]  label names the point in the tooltip and
//                table ("Mon, Dec 14"); axisLabel is the short text under the axis
//   series       [{ key, label, color, values: [number | null] }]  null = no value
//                (the line breaks there)
//   formatValue  turns a value into text for the axis, tooltip and table
//   caption      names the chart; screen readers also get every value as a table
//   periodLabel  heading of the first column in that table ("Day", "Week", "Month")
//   maxLabels    most labels under the axis (the first and last always show)
// A legend names the series above the plot. Pointing at the chart (or focusing
// it and pressing the arrow keys) moves a crosshair and lists each series' value.
import { useId, useState } from "react";
import { axisNumber, labelIndexes, niceScale } from "./scale.js";

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 300;
const EDGE = 1.5; // percent kept clear at each end, so end points are not cut off

// A smooth path through the points that never overshoots between them
// (monotone cubic), so a curve cannot dip below zero or above a peak.
function smoothPath(points) {
  if (points.length < 2) return "";
  if (points.length === 2) return `M${points[0][0]},${points[0][1]} L${points[1][0]},${points[1][1]}`;
  const slopes = points.slice(0, -1).map(([x, y], index) => (points[index + 1][1] - y) / (points[index + 1][0] - x));
  const tangents = points.map((_, index) => {
    if (index === 0) return slopes[0];
    if (index === points.length - 1) return slopes.at(-1);
    const before = slopes[index - 1];
    const after = slopes[index];
    return before * after <= 0 ? 0 : (before + after) / 2;
  });
  let path = `M${points[0][0]},${points[0][1]}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const [x0, y0] = points[index];
    const [x1, y1] = points[index + 1];
    const third = (x1 - x0) / 3;
    path += ` C${x0 + third},${y0 + tangents[index] * third} ${x1 - third},${y1 - tangents[index + 1] * third} ${x1},${y1}`;
  }
  return path;
}

export default function LineChart({ labels, series, formatValue = (value) => value.toLocaleString(), caption, periodLabel = "Period", maxLabels = 7, integer = false }) {
  const [active, setActive] = useState(null);
  const fillId = `line-fill-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const all = series.flatMap((item) => item.values).filter((value) => value !== null && value !== undefined);
  const { top, ticks } = niceScale(Math.max(0, ...all), { integer });
  const count = labels.length;

  const xPercent = (index) => (count === 1 ? 50 : EDGE + (index / (count - 1)) * (100 - EDGE * 2));
  const yPercent = (value) => 100 - (value / top) * 100;
  const toView = (index, value) => [(xPercent(index) / 100) * VIEW_WIDTH, (yPercent(value) / 100) * VIEW_HEIGHT];

  // Runs of consecutive values for one series; each run is its own line.
  const runs = (values) => {
    const found = [];
    let run = [];
    values.forEach((value, index) => {
      if (value === null || value === undefined) {
        if (run.length) found.push(run);
        run = [];
      } else run.push(index);
    });
    if (run.length) found.push(run);
    return found;
  };

  const nearestIndex = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const percent = ((event.clientX - box.left) / box.width) * 100;
    const index = Math.round(((percent - EDGE) / (100 - EDGE * 2)) * (count - 1));
    return Math.min(count - 1, Math.max(0, index));
  };

  const onKeyDown = (event) => {
    const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive((current) => {
      const start = current ?? (moves[event.key] > 0 ? -1 : count);
      return Math.min(count - 1, Math.max(0, start + moves[event.key]));
    });
  };

  // Axis labels; one that would sit on top of the last label is left out.
  const shown = new Set([...labelIndexes(count, maxLabels)].filter((index) => index === count - 1 || xPercent(count - 1) - xPercent(index) >= 110 / maxLabels));
  const major = labelIndexes(count, 3);
  const showDots = count <= 31;

  return (
    <figure className="line-chart">
      <ul className="chart-legend">
        {series.map((item) => (
          <li key={item.key}><span className="chart-legend-swatch" style={{ background: item.color }} aria-hidden="true" />{item.label}</li>
        ))}
      </ul>
      <div
        className="line-chart-plot"
        tabIndex={0}
        role="group"
        aria-label={`${caption}. Use the left and right arrow keys to read each point.`}
        onPointerMove={(event) => setActive(nearestIndex(event))}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((current) => current ?? count - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      >
        {ticks.map((tick) => (
          <span key={tick} className="chart-tick" style={{ bottom: `${(tick / top) * 100}%` }} aria-hidden="true">
            <span>{axisNumber(tick, top)}</span>
          </span>
        ))}
        <svg className="line-chart-svg" viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={series[0]?.color} stopOpacity="0.22" />
              <stop offset="100%" stopColor={series[0]?.color} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {/* Later series are drawn first, so the main one stays on top. */}
          {[...series].reverse().map((item) => runs(item.values).map((indexes) => {
            const points = indexes.map((index) => toView(index, item.values[index]));
            const line = smoothPath(points);
            const filled = item === series[0] && points.length > 1;
            return (
              <g key={`${item.key}-${indexes[0]}`}>
                {filled && <path d={`${line} L${points.at(-1)[0]},${VIEW_HEIGHT} L${points[0][0]},${VIEW_HEIGHT} Z`} fill={`url(#${fillId})`} />}
                {points.length > 1 && <path d={line} fill="none" stroke={item.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
              </g>
            );
          }))}
        </svg>
        {series.map((item) => item.values.map((value, index) => {
          if (value === null || value === undefined) return null;
          const lone = (item.values[index - 1] ?? null) === null && (item.values[index + 1] ?? null) === null;
          if (!showDots && !lone && active !== index) return null;
          return (
            <span
              key={`${item.key}-${index}`}
              className={`line-chart-dot ${active === index ? "is-active" : ""}`.trim()}
              style={{ left: `${xPercent(index)}%`, top: `${yPercent(value)}%`, background: item.color }}
              aria-hidden="true"
            />
          );
        }))}
        {active !== null && <span className="line-chart-crosshair" style={{ left: `${xPercent(active)}%` }} aria-hidden="true" />}
        <div
          className={`chart-tooltip ${active !== null ? "is-visible" : ""} ${active !== null && xPercent(active) > 60 ? "is-left" : ""}`.trim()}
          style={active !== null ? { left: `${xPercent(active)}%` } : undefined}
          role="status"
        >
          {active !== null && (
            <>
              <span>{labels[active].label}</span>
              {series.map((item) => (
                <span key={item.key} className="chart-tooltip-row">
                  <span className="chart-tooltip-key" style={{ background: item.color }} aria-hidden="true" />
                  {item.label}: <strong>{item.values[active] === null || item.values[active] === undefined ? "No records" : formatValue(item.values[active])}</strong>
                </span>
              ))}
            </>
          )}
        </div>
      </div>
      <div className="line-chart-labels" aria-hidden="true">
        {labels.map((item, index) => shown.has(index) && (
          <span
            key={`${item.label}-${index}`}
            className={[index === 0 && "is-first", index === count - 1 && "is-last", !major.has(index) && "is-minor"].filter(Boolean).join(" ") || undefined}
            style={{ left: `${xPercent(index)}%` }}
          >
            {item.axisLabel ?? item.label}
          </span>
        ))}
      </div>
      <div className="visually-hidden">
        <table>
          {caption && <caption>{caption}</caption>}
          <thead><tr><th scope="col">{periodLabel}</th>{series.map((item) => <th key={item.key} scope="col">{item.label}</th>)}</tr></thead>
          <tbody>
            {labels.map((item, index) => (
              <tr key={`${item.label}-${index}`}>
                <th scope="row">{item.label}</th>
                {series.map((line) => <td key={line.key}>{line.values[index] === null || line.values[index] === undefined ? "No records" : formatValue(line.values[index])}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
