// One series over time as a line with a soft fill, e.g. eggs collected each day.
//   data         [{ label, axisLabel, value | null, note?, partial? }]  null = nothing recorded,
//                so the line breaks there instead of dropping to zero.
//                label names the point in the tooltip and table ("Dec 18, 2026");
//                axisLabel is the short text under the axis ("Dec 18"); note is
//                an optional second line for the tooltip ("81% laying rate"). partial
//                marks the last point as unfinished (the current month so far): the
//                line into it is dashed and not filled, so a short month is not read as a fall.
//   formatValue  turns a value into text for the axis, tooltip and table
//   caption      names the chart; screen readers also get every value as a table
//   color        the line colour
//   periodLabel  heading of the first column in the screen-reader table ("Date", "Month")
//   maxLabels    most labels under the axis on wide screens (phones show three)
//   points       true puts a dot on every recorded point (good for a few points, e.g. months)
// Pointing at the chart (or focusing it and pressing the arrow keys) moves a
// crosshair to the nearest point and shows its value.
import { useId, useState } from "react";
import { axisNumber, labelIndexes, niceScale } from "./scale.js";

const VIEW_WIDTH = 1000;
const VIEW_HEIGHT = 300;
const EDGE = 1.5; // percent of the width kept clear at each end, so end points are not cut off

export default function AreaChart({ data, formatValue = (value) => value.toLocaleString(), caption, valueLabel = "Value", periodLabel = "Date", maxLabels = 7, points = false, color = "var(--brand-500)", integer = false }) {
  const [active, setActive] = useState(null);
  const fillId = `area-fill-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const values = data.map((item) => item.value);
  const { top, ticks } = niceScale(Math.max(0, ...values.filter((value) => value !== null)), { integer });

  const xPercent = (index) => (data.length === 1 ? 50 : EDGE + (index / (data.length - 1)) * (100 - EDGE * 2));
  const yPercent = (value) => 100 - (value / top) * 100;
  const toView = (index, value) => `${(xPercent(index) / 100) * VIEW_WIDTH},${(yPercent(value) / 100) * VIEW_HEIGHT}`;

  // Runs of consecutive recorded points; each is drawn as its own line and fill.
  const segments = [];
  let run = [];
  data.forEach((item, index) => {
    if (item.value === null) {
      if (run.length) segments.push(run);
      run = [];
    } else {
      run.push(index);
    }
  });
  if (run.length) segments.push(run);

  const nearestIndex = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const percent = ((event.clientX - box.left) / box.width) * 100;
    const index = Math.round(((percent - EDGE) / (100 - EDGE * 2)) * (data.length - 1));
    return Math.min(data.length - 1, Math.max(0, index));
  };

  const onKeyDown = (event) => {
    const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive((current) => {
      const start = current ?? (moves[event.key] > 0 ? -1 : data.length);
      return Math.min(data.length - 1, Math.max(0, start + moves[event.key]));
    });
  };

  const shown = labelIndexes(data.length, maxLabels);
  const dotIndexes = (points
    ? data.map((_, index) => index).filter((index) => data[index].value !== null)
    : segments.filter((indexes) => indexes.length === 1).map(([index]) => index)
  ).filter((index) => !data[index].partial);
  const major = labelIndexes(data.length, 3); // the ones kept on narrow screens
  const point = active === null ? null : data[active];

  return (
    <figure className="area-chart">
      <div
        className="area-chart-plot"
        tabIndex={0}
        role="group"
        aria-label={`${caption}. Use the left and right arrow keys to read each point.`}
        onPointerMove={(event) => setActive(nearestIndex(event))}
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
        <svg className="area-chart-svg" viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.18" />
              <stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {segments.map((all) => {
            // An unfinished last point is drawn separately, dashed and unfilled.
            const endsPartial = data[all.at(-1)].partial && all.length > 1;
            const indexes = endsPartial ? all.slice(0, -1) : all;
            const line = indexes.map((index, position) => `${position ? "L" : "M"}${toView(index, data[index].value)}`).join(" ");
            const baseline = VIEW_HEIGHT;
            const area = `${line} L${(xPercent(indexes.at(-1)) / 100) * VIEW_WIDTH},${baseline} L${(xPercent(indexes[0]) / 100) * VIEW_WIDTH},${baseline} Z`;
            const tail = endsPartial && `M${toView(indexes.at(-1), data[indexes.at(-1)].value)} L${toView(all.at(-1), data[all.at(-1)].value)}`;
            return (
              <g key={all[0]}>
                {indexes.length > 1 && <path d={area} fill={`url(#${fillId})`} />}
                {indexes.length > 1 && <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
                {tail && <path d={tail} fill="none" stroke={color} strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
              </g>
            );
          })}
        </svg>
        {/* Dots: on every point when points is set, otherwise only on a lone point
            between gaps (it has no line to show it). An unfinished last point gets
            a hollow dot instead. */}
        {dotIndexes.map((index) => (
          <span key={index} className={`area-chart-dot ${points ? "is-point" : ""}`.trim()} style={{ left: `${xPercent(index)}%`, top: `${yPercent(data[index].value)}%`, background: color }} aria-hidden="true" />
        ))}
        {data.at(-1)?.partial && data.at(-1).value !== null && (
          <span className="area-chart-dot is-partial" style={{ left: `${xPercent(data.length - 1)}%`, top: `${yPercent(data.at(-1).value)}%`, borderColor: color }} aria-hidden="true" />
        )}
        {point && (
          <>
            <span className="area-chart-crosshair" style={{ left: `${xPercent(active)}%` }} aria-hidden="true" />
            {point.value !== null && (
              <span className="area-chart-dot is-active" style={{ left: `${xPercent(active)}%`, top: `${yPercent(point.value)}%`, background: color }} aria-hidden="true" />
            )}
          </>
        )}
        <div
          className={`chart-tooltip ${point ? "is-visible" : ""} ${active !== null && xPercent(active) > 60 ? "is-left" : ""}`.trim()}
          style={point ? { left: `${xPercent(active)}%` } : undefined}
          role="status"
        >
          {point && (
            <>
              <strong>{point.value === null ? "Not recorded" : formatValue(point.value)}</strong>
              <span>{point.label}</span>
              {point.note && point.value !== null && <span>{point.note}</span>}
            </>
          )}
        </div>
      </div>
      <div className="area-chart-labels" aria-hidden="true">
        {data.map((item, index) => shown.has(index) && (
          <span
            key={item.label}
            className={[index === 0 && "is-first", index === data.length - 1 && "is-last", !major.has(index) && "is-minor"].filter(Boolean).join(" ") || undefined}
            style={{ left: `${xPercent(index)}%` }}
          >
            {item.axisLabel ?? item.label}
          </span>
        ))}
      </div>
      <div className="visually-hidden">
        <table>
          {caption && <caption>{caption}</caption>}
          <thead><tr><th scope="col">{periodLabel}</th><th scope="col">{valueLabel}</th></tr></thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.label}>
                <th scope="row">{item.label}</th>
                <td>{item.value === null ? "Not recorded" : `${formatValue(item.value)}${item.note ? `, ${item.note}` : ""}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
