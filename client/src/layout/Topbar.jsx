// The page header shown on every page: title, a one-line description, and a
// slot on the right that pages fill with <PageActions>. On the dashboard the
// title is a greeting and the description is today's date.
import { useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import { pageForPath } from "../lib/navigation.js";

function greeting(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Topbar({ actionsRef }) {
  const page = pageForPath(useLocation().pathname);
  const { user } = useAuth();
  const isDashboard = page.area === "dashboard";
  const now = new Date();
  const firstName = user?.name?.trim().split(/\s+/)[0];

  const title = isDashboard ? `${greeting(now.getHours())}${firstName ? `, ${firstName}` : ""}` : page.label;
  const description = isDashboard
    ? `${now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}. Here is how the farm is doing today.`
    : page.description;

  return (
    <header className="page-header">
      <div className="page-header-text">
        <h1 tabIndex={-1}>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      <div className="page-header-actions" ref={actionsRef} />
    </header>
  );
}
