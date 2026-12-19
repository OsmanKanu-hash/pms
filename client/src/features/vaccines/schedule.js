// Display rules for a batch's vaccine checklist. The status of each item
// (done, overdue, due, upcoming) comes from the server; this only works out
// dates and wording from it.
import { daysBetween, longDate, shiftDate, shortDate } from "../../lib/format.js";

export const STATUS = {
  done: { label: "Given", tone: "success" },
  overdue: { label: "Overdue", tone: "danger" },
  due: { label: "Due this week", tone: "warning" },
  upcoming: { label: "Upcoming", tone: "neutral" },
};

// The date a vaccine falls due for this batch, or null when the birds were
// already older than that when they arrived. Uses the server's own age rule:
// age on arrival plus the days since arrival.
export function dueDateFor(batch, item) {
  const daysAfterArrival = item.dueAgeDays - batch.ageAtArrivalWeeks * 7;
  return daysAfterArrival < 0 ? null : shiftDate(batch.arrivalDate, daysAfterArrival);
}

const plural = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;

// One short line about when the vaccine is due, e.g. "Due in 3 days".
export function dueText(batch, item, todayKey) {
  if (item.completed) return item.completedOn ? `Given ${longDate(item.completedOn)}` : "Given";
  const due = dueDateFor(batch, item);
  if (!due) return "Due before the birds arrived";
  const days = daysBetween(todayKey, due);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1 && days <= 14) return `Due in ${days} days, ${shortDate(due)}`;
  if (days < 0) return `${plural(-days, "day")} late, was due ${shortDate(due)}`;
  return `Due ${longDate(due)}`;
}

// Counts for one batch's checklist, and the next vaccine still to give.
export function summarise(schedule = []) {
  const count = (status) => schedule.filter((item) => item.status === status).length;
  return {
    total: schedule.length,
    given: count("done"),
    overdue: count("overdue"),
    dueSoon: count("due"),
    next: schedule.find((item) => !item.completed) ?? null,
  };
}
