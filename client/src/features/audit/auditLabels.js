// Words, icons and colours for the audit log's areas and actions. The server
// stores the area and action as codes ("eggs", "sign_in_failed").
import { Archive, Bird, CalendarCheck, CircleDollarSign, Egg, LogIn, LogOut, Pencil, Plus, ShieldAlert, Skull, Sprout, Trash2, Users } from "lucide-react";

export const AREAS = {
  birds: { label: "Birds", icon: Bird },
  eggs: { label: "Eggs", icon: Egg },
  mortality: { label: "Mortality", icon: Skull },
  vaccines: { label: "Vaccines", icon: CalendarCheck },
  formula: { label: "Formula", icon: Sprout },
  income: { label: "Income", icon: CircleDollarSign },
  expenditure: { label: "Expenses", icon: CircleDollarSign },
  access: { label: "Team", icon: Users },
  auth: { label: "Sign-in", icon: LogIn },
};

// tone picks the label's colour in CSS (.audit-action.is-<tone>).
export const ACTIONS = {
  create: { label: "Added", tone: "create", icon: Plus },
  update: { label: "Changed", tone: "update", icon: Pencil },
  delete: { label: "Deleted", tone: "delete", icon: Trash2 },
  archive: { label: "Archived", tone: "archive", icon: Archive },
  sign_in: { label: "Signed in", tone: "session", icon: LogIn },
  sign_out: { label: "Signed out", tone: "session", icon: LogOut },
  sign_in_failed: { label: "Failed sign-in", tone: "alert", icon: ShieldAlert },
};

export const areaFor = (area) => AREAS[area] ?? { label: area, icon: Pencil };
export const actionFor = (action) => ACTIONS[action] ?? { label: action, tone: "session", icon: Pencil };
