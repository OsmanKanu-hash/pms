// Page title, the signed-in user, today's date and the sign-out button.
import { useLocation } from "react-router-dom";
import { LogOut, UserRound } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { pageForPath } from "../lib/navigation.js";

export default function Topbar() {
  const { user, role, logout } = useAuth();
  const page = pageForPath(useLocation().pathname);
  const PageIcon = page.icon;

  return (
    <header className="topbar">
      <div>
        <p className="topbar-kicker">POULTRY FARM MANAGEMENT</p>
        <h1>{page.label}</h1>
        <span className="topbar-subtitle">A clearer view of your flock, production and farm performance.</span>
      </div>
      <div className="topbar-actions">
        <div className="user-chip">
          <UserRound size={18} aria-hidden="true" />
          <span>
            {role?.label}
            <strong>{user?.name}</strong>
          </span>
        </div>
        <div className="date-pill">
          <PageIcon size={18} aria-hidden="true" />
          {new Date().toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
        </div>
        <button className="secondary-button" type="button" onClick={logout}>
          <LogOut size={16} />
          Sign out
        </button>
      </div>
    </header>
  );
}
