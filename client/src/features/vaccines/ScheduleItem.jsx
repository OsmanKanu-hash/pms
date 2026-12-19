// One vaccine on a batch's checklist. People who can edit tick it off with a
// real checkbox (the whole row is its label); others see the status only.
import { CircleCheck, Circle } from "lucide-react";
import Badge from "../../components/Badge.jsx";
import { STATUS, dueText } from "./schedule.js";

export default function ScheduleItem({ item, batch, todayKey, canEdit, disabled, onToggle }) {
  const status = STATUS[item.status] ?? STATUS.upcoming;
  const id = `vaccine-${item.vaccineId}`;
  const Row = canEdit ? "label" : "div";

  return (
    <li className={`vaccine-item status-${item.status}`}>
      <Row className="vaccine-row" {...(canEdit && { htmlFor: id })}>
        <span className="vaccine-check">
          {canEdit ? (
            <input id={id} type="checkbox" checked={item.completed} disabled={disabled} onChange={onToggle} aria-describedby={`${id}-due`} />
          ) : item.completed ? (
            <CircleCheck size={20} aria-hidden="true" />
          ) : (
            <Circle size={20} aria-hidden="true" />
          )}
        </span>
        <span className="vaccine-body">
          <span className="vaccine-name">{item.name}</span>
          <span className="vaccine-note">{item.note}</span>
        </span>
        <span className="vaccine-meta">
          <Badge tone={status.tone}>{status.label}</Badge>
          <span className="vaccine-due" id={`${id}-due`}>
            <span className="vaccine-age">{item.ageLabel}</span> · {dueText(batch, item, todayKey)}
          </span>
        </span>
      </Row>
    </li>
  );
}
