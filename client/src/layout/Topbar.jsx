// Current page title and supporting description.
import { useLocation } from "react-router-dom";
import { pageForPath } from "../lib/navigation.js";

export default function Topbar() {
  const page = pageForPath(useLocation().pathname);

  return (
    <header className="topbar">
      <div>
        <p className="topbar-kicker">POULTRY FARM MANAGEMENT</p>
        <h1>{page.label}</h1>
        <span className="topbar-subtitle">A clearer view of your flock, production and farm performance.</span>
      </div>
    </header>
  );
}
