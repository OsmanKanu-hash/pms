// Desktop sidebar: brand, role-filtered navigation in sections, and the
// signed-in user with sign-out. Hidden on small screens, where MobileNav takes over.
import { NavLink } from "react-router-dom";
import { Bird, LogOut } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { initials } from "../lib/format.js";
import { brand, groupedPages } from "../lib/navigation.js";

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <Bird size={18} strokeWidth={2} />
    </span>
  );
}

export function UserSummary({ user, role }) {
  return (
    <div className="user-summary">
      <span className="avatar" aria-hidden="true">{initials(user?.name)}</span>
      <span className="user-summary-text">
        <strong>{user?.name}</strong>
        {role && <span>{role.label}</span>}
      </span>
    </div>
  );
}

export default function Sidebar() {
  const { user, role, canRead, logout } = useAuth();

  return (
    <aside className="app-sidebar">
      <div className="sidebar-brand">
        <BrandMark />
        <span className="sidebar-brand-text">
          <strong>{brand.name}</strong>
          <span>{brand.tagline}</span>
        </span>
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {groupedPages(canRead).map((group) => (
          <div className="nav-group" key={group.id}>
            <p className="nav-group-label" id={`nav-group-${group.id}`}>{group.label}</p>
            <ul aria-labelledby={`nav-group-${group.id}`}>
              {group.pages.map(({ path, label, icon: Icon }) => (
                <li key={path}>
                  <NavLink className="nav-link" to={path} end={path === "/"}>
                    <Icon size={18} aria-hidden="true" />
                    <span>{label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <UserSummary user={user} role={role} />
        <button className="icon-button sidebar-signout-button" type="button" onClick={logout} aria-label="Sign out" title="Sign out">
          <LogOut size={17} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
