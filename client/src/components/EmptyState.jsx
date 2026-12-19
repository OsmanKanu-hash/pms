// What a list shows when it has nothing in it: an icon, what is going on,
// and (optionally) the action that fixes it.
//
//   <EmptyState icon={Bird} title="No batches yet" description="…" action={<button …>Record new birds</button>} />
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && (
        <span className="empty-state-icon" aria-hidden="true">
          <Icon size={20} />
        </span>
      )}
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {action && <div className="empty-state-action">{action}</div>}
    </div>
  );
}
