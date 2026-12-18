// Brand, signed-in profile, role-filtered navigation and sign-out.
import { NavLink } from "react-router-dom";
import { Bird, LogOut, UserRound } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { pages } from "../lib/navigation.js";

export default function Sidebar() {
  const { user, role, canRead, logout } = useAuth();

  return (
    <aside className="sidebar">
      <div className="brand">
        <Bird aria-hidden="true" />
        <div>
          <span>Poultry</span>
          <strong>Farm Manager</strong>
        </div>
      </div>
      {role && <div className="sidebar-profile">
        <UserRound size={18} aria-hidden="true" />
        <div><span>{role.label}</span><strong>{user?.name}</strong></div>
      </div>}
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
      <button className="sidebar-signout" type="button" onClick={logout}><LogOut size={17} aria-hidden="true" />Sign out</button>
    </aside>
  );
}
