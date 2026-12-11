import { Check } from "lucide-react";
import { shortDate } from "../../lib/format.js";

const STATUS_LABELS = { done: "Done", overdue: "Overdue", due: "Due now", upcoming: "Upcoming" };

// One vaccine on the checklist. Clicking it marks it done or not done.
export default function ScheduleItem({ item, canEdit, disabled, onToggle }) {
  return (
    <button
      className={`schedule-item ${item.status}`}
      type="button"
      onClick={onToggle}
      disabled={!canEdit || disabled}
      aria-pressed={item.completed}
    >
      <span className="schedule-age">{item.ageLabel}</span>
      <span className="schedule-text">
        <strong>{item.name}</strong>
        <small>{item.note}</small>
      </span>
      <span className="schedule-status">
        {item.completed && <Check size={14} aria-hidden="true" />}
        {STATUS_LABELS[item.status]}
        {item.completedOn && ` · ${shortDate(item.completedOn)}`}
      </span>
    </button>
  );
}
