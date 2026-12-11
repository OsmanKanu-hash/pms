import { useState } from "react";
import { ShieldCheck, UserRound } from "lucide-react";
import { ROLES, getRole } from "@shared/permissions.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import Module from "../../components/Module.jsx";
import Notice from "../../components/Notice.jsx";
import QueryState from "../../components/QueryState.jsx";
import RowActions from "../../components/RowActions.jsx";
import Table from "../../components/Table.jsx";
import { useCrudForm } from "../../hooks/useCrudForm.js";
import RoleCard from "./RoleCard.jsx";
import UserForm from "./UserForm.jsx";
import { useUserMutations, useUsers } from "./useUsers.js";

const emptyUser = () => ({ name: "", email: "", password: "", role: "attendant" });

export default function RoleAccessPage() {
  const { user: currentUser, canWrite } = useAuth();
  const canEdit = canWrite("access");
  const query = useUsers();
  const users = query.data ?? [];
  const { save, remove, error, isSaving } = useUserMutations();
  const form = useCrudForm(emptyUser);
  const [notice, setNotice] = useState("");

  async function submit(event) {
    event.preventDefault();
    setNotice("");
    const { name, email, password, role } = form.values;
    const saved = form.isEditing
      ? await save(form.editingId, { name, role, password })
      : await save(null, { name, email, password, role });
    if (!saved) return;
    setNotice(form.isEditing ? `${name}'s details were updated.` : `${name} was added with ${getRole(role).label} access.`);
    form.reset();
  }

  function edit(member) {
    setNotice("");
    form.startEdit(member.id, { name: member.name, email: member.email, password: "", role: member.role });
  }

  async function removeMember(member) {
    setNotice("");
    if (form.editingId === member.id) form.reset();
    if (await remove(member.id)) setNotice(`${member.name} was removed from the system.`);
  }

  return (
    <Module title="Role Access" icon={ShieldCheck}>
      <div className="access-intro">
        <div>
          <span className="eyebrow">PERMISSION CONTROL</span>
          <h3>Manage who can see and update farm data</h3>
          <p>Each person signs in with their own email and password, and sees only the pages their role needs.</p>
        </div>
        <span className="role-badge">Administrator access</span>
      </div>

      <div className="role-grid">
        {ROLES.map((role) => (
          <RoleCard key={role.id} role={role} />
        ))}
      </div>

      <section className="user-access">
        <div className="section-heading">
          <div>
            <h3>Team access</h3>
            <p>Add team members and assign their level of access.</p>
          </div>
          <span>{users.length} users</span>
        </div>
        {canEdit && <UserForm form={form} onSubmit={submit} isSaving={isSaving} />}
        <Notice tone="error">{error}</Notice>
        {!error && <Notice tone="success">{notice}</Notice>}
        <QueryState queries={[query]} />
        <Table
          headers={["Team member", "Email", "Role", "Access summary"]}
          showActions={canEdit}
          empty="No team members have been added."
          rows={users.map((member) => {
            const role = getRole(member.role);
            const isSelf = member.id === currentUser.id;
            return {
              key: member.id,
              cells: [
                <div className="team-member">
                  <UserRound size={17} aria-hidden="true" />
                  <span>
                    {member.name}
                    {isSelf && <small>You</small>}
                  </span>
                </div>,
                member.email,
                role?.label ?? member.role,
                role?.write.length ? `${role.write.length} update areas` : "View-only",
              ],
              actions: (
                <RowActions
                  onEdit={() => edit(member)}
                  onDelete={isSelf ? undefined : () => removeMember(member)}
                  confirmTitle={`Remove ${member.name}?`}
                  confirmMessage="They will no longer be able to sign in. Records they entered are kept."
                  confirmLabel="Remove"
                />
              ),
            };
          })}
        />
      </section>
    </Module>
  );
}
