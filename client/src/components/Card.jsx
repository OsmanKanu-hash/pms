// A white panel. Give it a title (and optionally a description and actions)
// for a header row; pass flush to let a table or list run edge to edge.
//
//   <Card title="Birds by type" description="Alive birds in each type">…</Card>
//   <Card flush>…toolbar, table, pagination…</Card>
export default function Card({ title, description, actions, flush = false, className = "", children, ...rest }) {
  const hasHeader = title || actions;
  return (
    <section className={`card ${flush ? "card-flush" : ""} ${className}`.trim()} {...rest}>
      {hasHeader && (
        <header className="card-header">
          <div className="card-header-text">
            {title && <h2 className="card-title">{title}</h2>}
            {description && <p className="card-description">{description}</p>}
          </div>
          {actions && <div className="card-actions">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}
