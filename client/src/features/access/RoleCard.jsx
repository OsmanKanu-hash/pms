// One role in the Roles summary: what it is for, how many pages it opens and
// which it can update.
import { pageForArea } from "../../lib/navigation.js";

export default function RoleCard({ role, count }) {
  const updates = role.write.map((area) => pageForArea(area)?.label).filter(Boolean);
  // Income and expenditure are two permissions but one page (Finance), so pages are counted, not areas.
  const opens = new Set(role.read.map((area) => pageForArea(area)?.path).filter(Boolean)).size;
  return (
    <li className="role-item">
      <div className="role-item-head">
        <strong>{role.label}</strong>
        <span>{count} {count === 1 ? "person" : "people"}</span>
      </div>
      <p>{role.description}</p>
      <p className="role-item-access">
        Opens {opens} {opens === 1 ? "page" : "pages"} · {updates.length ? `Updates ${updates.join(", ")}` : "View only"}
      </p>
    </li>
  );
}
