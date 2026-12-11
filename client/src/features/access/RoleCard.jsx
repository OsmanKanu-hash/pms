import { pageForArea } from "../../lib/navigation.js";

// Describes one role: how many pages it can open and which it can update.
export default function RoleCard({ role }) {
  const updates = role.write.map((area) => pageForArea(area)?.label).filter(Boolean);
  return (
    <article className="role-card">
      <div className="card-heading">
        <h3>{role.label}</h3>
        <span>{role.read.length} pages</span>
      </div>
      <p>{role.description}</p>
      <strong>Can update</strong>
      <small>{updates.length ? updates.join(", ") : "View-only access"}</small>
    </article>
  );
}
