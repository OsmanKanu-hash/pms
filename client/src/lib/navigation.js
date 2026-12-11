// The pages of the system. `area` is the permission checked for each one
// (see shared/permissions.js).
import {
  BarChart3,
  Bird,
  BookOpen,
  CalendarCheck,
  CircleDollarSign,
  Egg,
  Home,
  ReceiptText,
  ShieldCheck,
  Skull,
  Sprout,
  Wheat,
} from "lucide-react";

export const pages = [
  { area: "dashboard", path: "/", label: "Dashboard", icon: Home },
  { area: "analysis", path: "/analysis", label: "Analysis", icon: BarChart3 },
  { area: "income", path: "/income", label: "Income", icon: CircleDollarSign },
  { area: "expenditure", path: "/expenditure", label: "Expenditures", icon: ReceiptText },
  { area: "birds", path: "/birds", label: "Birds", icon: Bird },
  { area: "eggs", path: "/eggs", label: "Eggs", icon: Egg },
  { area: "mortality", path: "/mortality", label: "Mortality", icon: Skull },
  { area: "vaccines", path: "/vaccines", label: "Vaccines", icon: CalendarCheck },
  { area: "feeding", path: "/feeding", label: "Feeding", icon: Wheat },
  { area: "formula", path: "/formula", label: "Formula", icon: Sprout },
  { area: "notes", path: "/notes", label: "Notes", icon: BookOpen },
  { area: "access", path: "/access", label: "Role Access", icon: ShieldCheck },
];

export function pageForPath(pathname) {
  return pages.find((page) => page.path === pathname) ?? pages[0];
}

export function pageForArea(area) {
  return pages.find((page) => page.area === area);
}
