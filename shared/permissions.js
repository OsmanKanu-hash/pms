// Single source of truth for roles. Imported by the client (to hide pages and
// buttons) and by the server (to reject requests). The server check is the one
// that counts.
//
// An "area" is one section of the system. `read` lists the areas a role can
// open; `write` lists the areas where it can add, edit or delete.

export const AREAS = [
  "dashboard",
  "analysis",
  "income",
  "expenditure",
  "birds",
  "eggs",
  "mortality",
  "vaccines",
  "feeding",
  "formula",
  "notes",
  "access",
  "audit",
];

export const BIRD_TYPES = ["Broilers", "Layers", "Noilers"];

export const ROLES = [
  {
    id: "administrator",
    label: "Administrator",
    description: "Full system access, including user and role management.",
    read: AREAS,
    write: ["income", "expenditure", "birds", "eggs", "mortality", "vaccines", "formula", "access"],
  },
  {
    id: "manager",
    label: "Farm Manager",
    description: "Manage all farm operations and reports, without changing user access.",
    read: AREAS.filter((area) => area !== "access" && area !== "audit"),
    write: ["income", "expenditure", "birds", "eggs", "mortality", "vaccines", "formula"],
  },
  {
    id: "attendant",
    label: "Farm Attendant",
    description: "Record daily flock activity and view operational guidance.",
    read: ["dashboard", "birds", "eggs", "mortality", "vaccines", "feeding", "notes"],
    write: ["birds", "eggs", "mortality", "vaccines"],
  },
  {
    id: "finance",
    label: "Finance Officer",
    description: "Maintain financial records and review farm performance.",
    read: ["dashboard", "analysis", "income", "expenditure", "feeding", "notes"],
    write: ["income", "expenditure"],
  },
  {
    id: "viewer",
    label: "Viewer",
    description: "View farm information without making changes.",
    read: ["dashboard", "analysis", "feeding", "notes"],
    write: [],
  },
];

export const ROLE_IDS = ROLES.map((role) => role.id);

export function getRole(roleId) {
  return ROLES.find((role) => role.id === roleId) ?? null;
}

export function canRead(roleId, area) {
  return getRole(roleId)?.read.includes(area) ?? false;
}

export function canWrite(roleId, area) {
  return getRole(roleId)?.write.includes(area) ?? false;
}
