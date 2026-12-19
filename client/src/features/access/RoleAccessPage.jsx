// Role Access: the team (search, filter by role, pages) and what each role
// can do. Team members are added and edited in a dialog. Same layout as the
// Birds page.
import { Plus, Users } from "lucide-react";
import { useMemo } from "react";
import { ROLES, getRole } from "@shared/permissions.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import Badge from "../../components/Badge.jsx";
import Card from "../../components/Card.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import ListToolbar from "../../components/ListToolbar.jsx";
import Notice from "../../components/Notice.jsx";
import Pagination from "../../components/Pagination.jsx";
import RowActions from "../../components/RowActions.jsx";
import Table from "../../components/Table.jsx";
import { useListControls } from "../../hooks/useListControls.js";
import { useRecordDialog } from "../../hooks/useRecordDialog.js";
import PageActions from "../../layout/PageActions.jsx";
import { initials } from "../../lib/format.js";
import RoleCard from "./RoleCard.jsx";
import UserForm from "./UserForm.jsx";
import { useUserMutations, useUsers } from "./useUsers.js";

const EMAIL = /^\S+@\S+\.\S+$/;

function validate(values, isEditing) {
  const password = values.password;
  return {
    name: !values.name.trim() && "Enter the team member's name.",
    email: !isEditing && (!values.email.trim() ? "Enter their email address." : !EMAIL.test(values.email.trim()) && "Enter a valid email address."),
    password: isEditing
      ? password !== "" && password.length < 8 && "Use at least 8 characters, or leave it blank."
      : password.length < 8 && "Use at least 8 characters.",
  };
}

export default function RoleAccessPage() {
  const { user: currentUser, canWrite } = useAuth();
  const canEdit = canWrite("access");
  const query = useUsers();
  const users = useMemo(() => query.data ?? [], [query.data]);
  const loading = query.isLoading;

  const editor = useRecordDialog({
    mutations: useUserMutations(),
    createEmpty: () => ({ name: "", email: "", password: "", role: "attendant" }),
    validate,
    toPayload: (values, isEditing) => (isEditing
      ? { name: values.name.trim(), role: values.role, password: values.password }
      : { name: values.name.trim(), email: values.email.trim(), password: values.password, role: values.role }),
    messages: { created: "Team member added. They can sign in now.", updated: "Team member saved.", removed: "Team member removed." },
  });

  const list = useListControls(users, {
    matches: (member, query, role) => (!role || member.role === role)
      && (!query || [member.name, member.email, getRole(member.role)?.label].some((value) => String(value ?? "").toLowerCase().includes(query))),
  });

  const countByRole = useMemo(
    () => Object.fromEntries(ROLES.map((role) => [role.id, users.filter((member) => member.role === role.id).length])),
    [users],
  );

  const addButton = (
    <button className="primary-button" type="button" onClick={() => editor.openCreate()}>
      <Plus size={16} aria-hidden="true" />
      Add team member
    </button>
  );

  return (
    <div className="page-stack">
      {canEdit && <PageActions>{addButton}</PageActions>}
      {query.error && <Notice tone="error">{query.error.message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <div className="split-layout">
        <Card flush aria-label="Team members">
          <ListToolbar
            list={list}
            searchLabel="Search team members"
            filterLabel="Role"
            allLabel="All roles"
            filterOptions={ROLES.map((role) => ({ value: role.id, label: role.label }))}
          />
          <Table
            caption="Team members"
            headers={["Team member", "Role", "Access"]}
            showActions={canEdit}
            loading={loading}
            stackOnMobile
            empty={list.isFiltering ? (
              <EmptyState icon={Users} title="No matching team members" description="Try a different search or role."
                action={<button className="secondary-button" type="button" onClick={list.clear}>Clear filters</button>} />
            ) : (
              <EmptyState icon={Users} title="No team members yet" description="Add the people who work on the farm so each can sign in." action={canEdit && addButton} />
            )}
            rows={list.visible.map((member) => {
              const role = getRole(member.role);
              const isSelf = member.id === currentUser.id;
              return {
                key: member.id,
                cells: [
                  <span key="member" className="member-cell">
                    <span className="avatar" aria-hidden="true">{initials(member.name)}</span>
                    <span className="member-cell-text">
                      <span className="member-cell-name">
                        <span className="cell-strong">{member.name}</span>
                        {isSelf && <Badge tone="info">You</Badge>}
                      </span>
                      <span className="cell-muted">{member.email}</span>
                    </span>
                  </span>,
                  role?.label ?? member.role,
                  role?.write.length ? `Updates ${role.write.length} ${role.write.length === 1 ? "area" : "areas"}` : "View only",
                ],
                actions: (
                  <RowActions
                    label={member.name}
                    onEdit={() => editor.openEdit(member.id, { name: member.name, email: member.email, password: "", role: member.role })}
                    onDelete={isSelf ? undefined : () => editor.removeRecord(member.id)}
                    confirmTitle={`Remove ${member.name}?`}
                    confirmMessage="They will no longer be able to sign in. Records they entered are kept."
                    confirmLabel="Remove"
                  />
                ),
              };
            })}
          />
          {!loading && <Pagination page={list.page} pageSize={list.pageSize} total={list.filtered.length} onPageChange={list.setPage} label="Team member pages" />}
        </Card>

        <Card title="Roles" description="Each person sees only the pages their role needs.">
          <ul className="role-list">
            {ROLES.map((role) => <RoleCard key={role.id} role={role} count={countByRole[role.id] ?? 0} />)}
          </ul>
        </Card>
      </div>

      <Dialog
        open={editor.isOpen}
        title={editor.isEditing ? "Edit team member" : "Add team member"}
        description={editor.isEditing ? "Change their name, role or password." : "They sign in with this email and password."}
        onClose={editor.close}
        dismissible={!editor.isSaving}
      >
        <UserForm editor={editor} isSelf={editor.editingId === currentUser.id} />
      </Dialog>
    </div>
  );
}
