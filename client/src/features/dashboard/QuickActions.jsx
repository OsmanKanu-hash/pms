import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import { pageForArea } from "../../lib/navigation.js";

// `write` is the label for people who can change the area; `view` for those who can only look.
const shortcuts = [
  { area: "analysis", view: "View farm analysis" },
  { area: "income", write: "Record income", view: "View income" },
  { area: "expenditure", write: "Record expenditure", view: "View expenditure" },
  { area: "birds", write: "Register bird batches", view: "View bird batches" },
  { area: "eggs", write: "Record daily eggs", view: "View daily eggs" },
  { area: "mortality", write: "Record mortality", view: "View mortality" },
  { area: "vaccines", write: "Update vaccines", view: "Check vaccines" },
  { area: "formula", write: "Manage feed formulas", view: "View feed formulas" },
];

export default function QuickActions() {
  const { canRead, canWrite } = useAuth();

  return (
    <div className="dashboard-card quick-actions-card">
      <div className="card-title-row">
        <div>
          <span className="eyebrow">STAY PRODUCTIVE</span>
          <h2>Quick actions</h2>
        </div>
        <span className="card-icon">
          <Plus size={18} />
        </span>
      </div>
      <div className="shortcut-grid">
        {shortcuts
          .filter((shortcut) => canRead(shortcut.area))
          .map((shortcut) => {
            const page = pageForArea(shortcut.area);
            const Icon = page.icon;
            return (
              <Link key={shortcut.area} to={page.path}>
                <Icon size={20} />
                {shortcut.write && canWrite(shortcut.area) ? shortcut.write : shortcut.view}
              </Link>
            );
          })}
      </div>
    </div>
  );
}
