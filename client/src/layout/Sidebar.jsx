// Brand, navigation (only the pages this role can open) and the role card.
import { NavLink } from "react-router-dom";
import { Bird } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { pages } from "../lib/navigation.js";

export default function Sidebar() {
  const { role, canRead } = useAuth();

  return (
    <aside className="sidebar">
      <div className="brand">
        <Bird aria-hidden="true" />
        <div>
          <span>Poultry</span>
          <strong>Farm Manager</strong>
        </div>
      </div>
      <nav>
        {pages
          .filter((page) => canRead(page.area))
          .map((page) => {
            const Icon = page.icon;
            return (
              <NavLink key={page.path} to={page.path} end={page.path === "/"}>
                <Icon size={18} aria-hidden="true" />
                {page.label}
              </NavLink>
            );
          })}
      </nav>
      {role && (
        <div className="sidebar-user">
          <span>Current access</span>
          <strong>{role.label}</strong>
          <small>{role.description}</small>
        </div>
      )}
    </aside>
  );
}
