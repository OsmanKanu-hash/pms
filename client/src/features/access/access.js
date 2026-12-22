// What a role can do on each page, worked out from shared/permissions.js and
// the page list, for the Team page and the team member dialog.
//   "change"  the role can add, edit and delete there
//   "view"    the role can open the page but not change it
//   null      the page is hidden from the role
import { navGroups, pages } from "../../lib/navigation.js";

export function accessLevel(role, area) {
  if (role.write.includes(area)) return "change";
  if (role.read.includes(area)) return "view";
  return null;
}

// The pages a role opens, in sidebar order, each with its level.
export function rolePages(role) {
  return pages
    .map((page) => ({ page, level: accessLevel(role, page.area) }))
    .filter((item) => item.level);
}

// Every page under its sidebar section, for the permissions table.
export const pageGroups = navGroups
  .map((group) => ({ ...group, pages: pages.filter((page) => page.group === group.id) }))
  .filter((group) => group.pages.length > 0);

export const LEVEL_LABELS = { change: "Can change", view: "View only" };
