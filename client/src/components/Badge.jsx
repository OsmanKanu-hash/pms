// A small label for a status or a category.
//   tone  "neutral" | "success" | "warning" | "danger" | "info"  (status colours)
//   dot   a CSS colour for a leading dot, for categories that are not statuses
//
//   <Badge tone="danger">Overdue</Badge>
//   <Badge dot="var(--brand-500)">Layers</Badge>
export default function Badge({ tone = "neutral", dot, children }) {
  return (
    <span className={`badge tone-${tone}`}>
      {dot && <i className="badge-dot" style={{ background: dot }} aria-hidden="true" />}
      {children}
    </span>
  );
}
