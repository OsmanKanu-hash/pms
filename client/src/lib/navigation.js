// The pages of the system. `area` is the permission checked for each one
// (see shared/permissions.js); `group` is the sidebar section it sits in;
// `description` is the line under the page title.
import {
  BarChart3,
  Bird,
  BookOpen,
  CalendarCheck,
  CircleDollarSign,
  Egg,
  Home,
  ScrollText,
  Skull,
  Sprout,
  Users,
  Wheat,
} from "lucide-react";

export const brand = {
  name: "Bakolo Poultry",
  tagline: "Farm management",
};

// Sidebar sections, in display order.
export const navGroups = [
  { id: "overview", label: "Overview" },
  { id: "flock", label: "Flock" },
  { id: "finance", label: "Finance" },
  { id: "resources", label: "Resources" },
  { id: "admin", label: "Administration" },
];

export const pages = [
  { area: "dashboard", path: "/", label: "Dashboard", icon: Home, group: "overview", description: "Today's flock, production and finances at a glance." },
  { area: "analysis", path: "/analysis", label: "Analysis", icon: BarChart3, group: "overview", description: "Production, losses and profit across the farm." },
  { area: "birds", path: "/birds", label: "Birds", icon: Bird, group: "flock", description: "Register bird batches and see how many are alive in each." },
  { area: "eggs", path: "/eggs", label: "Eggs", icon: Egg, group: "flock", description: "Daily egg collection and production rate for each layer batch." },
  { area: "mortality", path: "/mortality", label: "Mortality", icon: Skull, group: "flock", description: "Record bird losses against their batch." },
  { area: "vaccines", path: "/vaccines", label: "Vaccines", icon: CalendarCheck, group: "flock", description: "Each batch's vaccination schedule, with what is due and overdue." },
  { area: "feeding", path: "/feeding", label: "Feeding", icon: Wheat, group: "flock", description: "Feed needed each day for every batch, split by time of day." },
  { area: "formula", path: "/formula", label: "Formula", icon: Sprout, group: "flock", description: "Feed mixes for each growth stage." },
  // Income and expenses share one page; it needs both permissions, which every role has together.
  { area: "income", path: "/finance", label: "Finance", icon: CircleDollarSign, group: "finance", description: "Money coming in and going out, and what the farm keeps." },
  { area: "notes", path: "/notes", label: "Notes", icon: BookOpen, group: "resources", description: "Practical guidance for day-to-day farm work." },
  { area: "access", path: "/team", label: "Team", icon: Users, group: "admin", description: "Who can sign in, and what each role can see and change." },
  { area: "audit", path: "/audit-log", label: "Audit log", icon: ScrollText, group: "admin", description: "Every change, sign-in and sign-out, with who did it and when. Entries cannot be edited or deleted." },
];

export function pageForPath(pathname) {
  return pages.find((page) => page.path === pathname) ?? pages[0];
}

export function pageForArea(area) {
  return pages.find((page) => page.area === area);
}

// The pages a user can open, grouped into sidebar sections. Empty sections are left out.
export function groupedPages(canRead) {
  return navGroups
    .map((group) => ({ ...group, pages: pages.filter((page) => page.group === group.id && canRead(page.area)) }))
    .filter((group) => group.pages.length > 0);
}
