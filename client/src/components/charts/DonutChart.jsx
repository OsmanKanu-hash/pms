// Parts of a whole as a ring, with the total in the middle and a legend beside
// it naming each part with its value and share.
//   segments     [{ key, label, value, color }]  zero values stay in the legend only
//   formatValue  turns a value into text
//   centerLabel  the words under the total in the middle ("Live birds")
//   icon         an optional lucide icon shown above the total
//   caption      names the chart for screen readers, who also get a table
//   shareInLegend  true to show each part's share after its value ("89 · 26%")
//                  instead of in a column of its own, for a narrow legend
// Pointing at a part (or its legend row) brings it forward and shows its value
// in the middle; the legend can be read with the keyboard too.
import { useState } from "react";

const RADIUS = 40;
const STROKE = 16;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 1.2; // length cut from each part, so the parts are separated by a hairline of surface

export default function DonutChart({ segments, formatValue = (value) => value.toLocaleString(), centerLabel, icon: Icon, caption, shareInLegend = false }) {
  const [active, setActive] = useState(null);
  const total = segments.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const visible = segments.filter((item) => item.value > 0);
  const share = (value) => (total ? Math.round((value / total) * 100) : 0);
  const focused = active === null ? null : segments.find((item) => item.key === active);

  let offset = 0;
  const arcs = visible.map((item) => {
    const length = (item.value / total) * CIRCUMFERENCE;
    const arc = { ...item, dash: Math.max(length - (visible.length > 1 ? GAP : 0), 0.001), offset };
    offset += length;
    return arc;
  });

  return (
    <figure className="donut-chart">
      <div className="donut-chart-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="var(--neutral-100)" strokeWidth={STROKE} />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              className={`donut-chart-arc ${active !== null && active !== arc.key ? "is-dimmed" : ""}`.trim()}
              cx="50" cy="50" r={RADIUS} fill="none"
              stroke={arc.color} strokeWidth={active === arc.key ? STROKE + 3 : STROKE}
              strokeDasharray={`${arc.dash} ${CIRCUMFERENCE - arc.dash}`}
              strokeDashoffset={-arc.offset}
              transform="rotate(-90 50 50)"
              onPointerEnter={() => setActive(arc.key)}
              onPointerLeave={() => setActive(null)}
            />
          ))}
        </svg>
        <div className="donut-chart-center" aria-hidden="true">
          {Icon && <Icon size={22} strokeWidth={1.75} />}
          <strong>{formatValue(focused ? focused.value : total)}</strong>
          <span>{focused ? `${focused.label} · ${share(focused.value)}%` : centerLabel}</span>
        </div>
      </div>
      <ul className="donut-chart-legend">
        {segments.map((item) => (
          <li
            key={item.key}
            tabIndex={0}
            className={active === item.key ? "is-active" : undefined}
            onPointerEnter={() => setActive(item.key)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(item.key)}
            onBlur={() => setActive(null)}
          >
            <span className="donut-chart-swatch" style={{ background: item.color }} aria-hidden="true" />
            <span className="donut-chart-name">
              <strong>{item.label}</strong>
              <span>{formatValue(item.value)}{shareInLegend && ` · ${share(item.value)}%`}</span>
            </span>
            {!shareInLegend && <span className="donut-chart-share">{share(item.value)}%</span>}
          </li>
        ))}
      </ul>
      <div className="visually-hidden">
        <table>
          {caption && <caption>{caption}</caption>}
          <thead><tr><th scope="col">Part</th><th scope="col">Value</th><th scope="col">Share</th></tr></thead>
          <tbody>
            {segments.map((item) => (
              <tr key={item.key}><th scope="row">{item.label}</th><td>{formatValue(item.value)}</td><td>{share(item.value)}%</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
