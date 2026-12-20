// One whole split into a few parts, e.g. vaccine doses given / due / overdue / upcoming.
//   parts   [{ key, label, value, color, ink: "light" | "dark" }]  in a fixed order;
//           ink is the text colour printed on that part's block
//   label   names the whole, for screen readers ("Vaccine doses")
//   size    "tall" prints each part's share on its block where it fits;
//           "thin" is a slim bar with no text, for use beside other figures
//   legend  false hides the legend (when the text beside the bar names the parts)
// The legend lists every part with its count, so no figure depends on colour alone.
import { formatNumber } from "../../lib/format.js";

const MIN_LABEL_SHARE = 12; // a block narrower than this share prints no text

export default function SegmentedBar({ parts, label, size = "tall", legend = true, formatValue = formatNumber }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  const share = (value) => (total ? Math.round((value / total) * 100) : 0);
  const summary = parts.map((part) => `${part.label} ${formatValue(part.value)} (${share(part.value)}%)`).join(", ");

  return (
    <figure className={`segmented segmented-${size}`}>
      <div className="segmented-bar" role="img" aria-label={`${label}: ${summary}`}>
        {total === 0 ? (
          <span className="segmented-part is-empty" />
        ) : (
          parts.filter((part) => part.value > 0).map((part) => (
            <span
              key={part.key}
              className={`segmented-part ink-${part.ink ?? "light"}`}
              style={{ flexGrow: part.value, background: part.color }}
              title={`${part.label}: ${formatValue(part.value)} (${share(part.value)}%)`}
            >
              {size === "tall" && share(part.value) >= MIN_LABEL_SHARE && `${share(part.value)}%`}
            </span>
          ))
        )}
      </div>
      {legend && (
        <ul className="segmented-legend" aria-hidden="true">
          {parts.map((part) => (
            <li key={part.key}>
              <span className="segmented-swatch" style={{ background: part.color }} />
              <span className="segmented-legend-label">{part.label}</span>
              <strong>{formatValue(part.value)}</strong>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
