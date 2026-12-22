// The pages one role opens, as small labels: a pencil marks the pages it can
// change, the rest it can only view. Used in the team member dialog and, on
// phones, in place of the permissions table.
import { Eye, Pencil } from "lucide-react";
import { LEVEL_LABELS, rolePages } from "./access.js";

export default function RolePages({ role, label }) {
  const items = rolePages(role);
  return (
    <ul className="role-pages" aria-label={label ?? `Pages a ${role.label} opens`}>
      {items.map(({ page, level }) => {
        const Icon = level === "change" ? Pencil : Eye;
        return (
          <li key={page.path} className={`is-${level}`}>
            <Icon size={12} aria-hidden="true" />
            {page.label}
            <span className="visually-hidden">, {LEVEL_LABELS[level].toLowerCase()}</span>
          </li>
        );
      })}
    </ul>
  );
}
