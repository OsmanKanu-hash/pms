// One role in the Roles summary: what it is for, how many pages it opens and
// which it can update.
import { pageForArea } from "../../lib/navigation.js";

export default function RoleCard({ role, count }) {
  const updates = role.write.map((area) => pageForArea(area)?.label).filter(Boolean);
  return (
    <li className="role-item">
      <div className="role-item-head">
        <strong>{role.label}</strong>
        <span>{count} {count === 1 ? "person" : "people"}</span>
      </div>
      <p>{role.description}</p>
      <p className="role-item-access">
        Opens {role.read.length} pages · {updates.length ? `Updates ${updates.join(", ")}` : "View only"}
      </p>
    </li>
  );
}
