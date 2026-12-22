// Team: the people who can sign in, shown as cards that a dropdown narrows to
// one role, and a table of what each role can see and change. People are
// added and edited in a dialog. This page is laid out differently from the
// record pages on purpose: a farm team is a handful of people, so everyone is
// shown at once, with no search or paging.
import { Eye, Filter, Minus, Pencil, Plus, ShieldCheck, UserPlus, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { ROLES, getRole } from "@shared/permissions.js";
import { useAuth } from "../../auth/AuthContext.jsx";
import Badge from "../../components/Badge.jsx";
import Card from "../../components/Card.jsx";
import CardHeading from "../../components/CardHeading.jsx";
import Dialog from "../../components/Dialog.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import Notice from "../../components/Notice.jsx";
import RowActions from "../../components/RowActions.jsx";
import Select from "../../components/Select.jsx";
import { useRecordDialog } from "../../hooks/useRecordDialog.js";
import PageActions from "../../layout/PageActions.jsx";
import { initials } from "../../lib/format.js";
import { LEVEL_LABELS, accessLevel, pageGroups } from "./access.js";
import RolePages from "./RolePages.jsx";
import UserForm from "./UserForm.jsx";
import { useUserMutations, useUsers } from "./useUsers.js";

const EMAIL = /^\S+@\S+\.\S+$/;
const ROLE_ORDER = Object.fromEntries(ROLES.map((role, index) => [role.id, index]));
const LEVEL_ICONS = { change: Pencil, view: Eye };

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

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

export default function TeamPage() {
  const { user: currentUser, canWrite } = useAuth();
  const canEdit = canWrite("access");
  const query = useUsers();
  const users = useMemo(() => query.data ?? [], [query.data]);
  const loading = query.isLoading;
  const [roleFilter, setRoleFilter] = useState("");
  const filterRole = getRole(roleFilter);

  const editor = useRecordDialog({
    mutations: useUserMutations(),
    createEmpty: () => ({ name: "", email: "", password: "", role: "attendant" }),
    validate,
    toPayload: (values, isEditing) => (isEditing
      ? { name: values.name.trim(), role: values.role, password: values.password }
      : { name: values.name.trim(), email: values.email.trim(), password: values.password, role: values.role }),
    messages: { created: "Team member added. They can sign in now.", updated: "Team member saved.", removed: "Team member removed." },
  });

  // Highest role first, then by name, so the list reads like an org chart.
  const sorted = useMemo(
    () => [...users].sort((a, b) => (ROLE_ORDER[a.role] ?? 99) - (ROLE_ORDER[b.role] ?? 99) || a.name.localeCompare(b.name)),
    [users],
  );
  const shown = roleFilter ? sorted.filter((member) => member.role === roleFilter) : sorted;
  const countByRole = useMemo(
    () => Object.fromEntries(ROLES.map((role) => [role.id, users.filter((member) => member.role === role.id).length])),
    [users],
  );
  const canChange = users.filter((member) => getRole(member.role)?.write.length).length;
  const roleOptions = [
    { value: "", label: loading ? "All roles" : `All roles · ${users.length}` },
    ...ROLES.map((role) => ({ value: role.id, label: loading ? role.label : `${role.label} · ${countByRole[role.id] ?? 0}` })),
  ];

  // With a role chosen, a new person starts in that role.
  const openAdd = () => editor.openCreate(roleFilter ? { role: roleFilter } : undefined);
  const addButton = (
    <button className="primary-button" type="button" onClick={openAdd}>
      <Plus size={16} aria-hidden="true" />
      Add team member
    </button>
  );

  return (
    <div className="page-stack team-page">
      {canEdit && <PageActions>{addButton}</PageActions>}
      {query.error && <Notice tone="error">{query.error.message}</Notice>}
      <Notice tone="error">{editor.pageError}</Notice>

      <Card flush className="team-people" aria-labelledby="team-people-title">
        <header className="team-section-head">
          <div className="team-people-title">
            <h2 className="card-title" id="team-people-title">
              <CardHeading icon={Users} note={loading ? null : plural(users.length, "person", "people")}>People</CardHeading>
            </h2>
            {!loading && users.length > 0 && (
              <p className="team-summary">
                <span><Pencil size={13} aria-hidden="true" />{canChange} can change records</span>
                <span><Eye size={13} aria-hidden="true" />{users.length - canChange} view only</span>
              </p>
            )}
          </div>
          <Select className="team-role-filter" label="Show people by role" icon={Filter}
            value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)} options={roleOptions} />
        </header>

        {loading ? (
          <ul className="people-grid" aria-hidden="true">
            {[0, 1, 2, 3].map((index) => <li key={index} className="person-card is-loading"><span className="loading-skeleton" /></li>)}
          </ul>
        ) : shown.length === 0 && !(canEdit && roleFilter) ? (
          <EmptyState icon={Users}
            title={roleFilter ? `No ${filterRole?.label ?? "people"} yet` : "No team members yet"}
            description={roleFilter ? "Nobody has this role." : "Add the people who work on the farm so each can sign in."}
            action={roleFilter
              ? <button className="secondary-button" type="button" onClick={() => setRoleFilter("")}>Show all roles</button>
              : canEdit && addButton} />
        ) : (
          <ul className="people-grid">
            {shown.map((member) => {
              const role = getRole(member.role);
              const isSelf = member.id === currentUser.id;
              return (
                <li key={member.id} className={`person-card ${isSelf ? "is-self" : ""}`.trim()} data-role={member.role}>
                  <div className="person-top">
                    <span className="person-avatar" aria-hidden="true">{initials(member.name)}</span>
                    <div className="person-text">
                      <span className="person-name">
                        <strong>{member.name}</strong>
                        {isSelf && <Badge tone="info">You</Badge>}
                      </span>
                      <span className="person-email" title={member.email}>{member.email}</span>
                    </div>
                  </div>
                  <div className="person-foot">
                    <span className="role-pill"><i aria-hidden="true" />{role?.label ?? member.role}</span>
                    {canEdit && (
                      <RowActions
                        label={member.name}
                        onEdit={() => editor.openEdit(member.id, { name: member.name, email: member.email, password: "", role: member.role })}
                        onDelete={isSelf ? undefined : () => editor.removeRecord(member.id)}
                        confirmTitle={`Remove ${member.name}?`}
                        confirmMessage="They will no longer be able to sign in. Records they entered are kept."
                        confirmLabel="Remove"
                      />
                    )}
                  </div>
                </li>
              );
            })}
            {canEdit && (
              <li className="person-card person-add">
                <button type="button" onClick={openAdd}>
                  <span className="person-add-icon" aria-hidden="true"><UserPlus size={20} /></span>
                  <span>
                    <strong>{filterRole ? `Add a ${filterRole.label}` : "Add team member"}</strong>
                    <span>They sign in with their email and a password you set.</span>
                  </span>
                </button>
              </li>
            )}
          </ul>
        )}
      </Card>

      <Card flush className="team-access" aria-labelledby="team-access-title">
        <header className="team-section-head">
          <div>
            <h2 className="card-title" id="team-access-title"><CardHeading icon={ShieldCheck}>What each role can do</CardHeading></h2>
            <p className="card-description">The pages each role opens, and where it can add, edit or delete. Roles are fixed; change a person's role to change what they can do.</p>
          </div>
          <ul className="access-legend" aria-label="Key">
            <li className="is-change"><span className="access-mark"><Pencil size={12} aria-hidden="true" /></span>{LEVEL_LABELS.change}</li>
            <li className="is-view"><span className="access-mark"><Eye size={12} aria-hidden="true" /></span>{LEVEL_LABELS.view}</li>
            <li className="is-none"><span className="access-mark"><Minus size={12} aria-hidden="true" /></span>No access</li>
          </ul>
        </header>

        <div className="access-matrix-wrap">
          <table className="access-matrix">
            <caption className="visually-hidden">What each role can see and change, page by page</caption>
            {/* The chosen role's column is tinted from top to bottom. */}
            <colgroup>
              <col className="access-page-col" />
              {ROLES.map((role) => <col key={role.id} data-role={role.id} className={roleFilter === role.id ? "is-selected" : undefined} />)}
            </colgroup>
            <thead>
              <tr>
                <th scope="col"><span className="visually-hidden">Page</span></th>
                {ROLES.map((role) => (
                  <th key={role.id} scope="col" data-role={role.id} title={role.description}
                    className={roleFilter === role.id ? "is-selected" : undefined}>
                    <span className="access-role"><i aria-hidden="true" />{role.label}</span>
                    <span className="access-role-count">{plural(countByRole[role.id] ?? 0, "person", "people")}</span>
                  </th>
                ))}
              </tr>
            </thead>
            {pageGroups.map((group) => (
              <tbody key={group.id}>
                <tr className="access-group">
                  <th scope="colgroup" colSpan={ROLES.length + 1}>{group.label}</th>
                </tr>
                {group.pages.map((page) => {
                  const PageIcon = page.icon;
                  return (
                    <tr key={page.path}>
                      <th scope="row"><span className="access-page"><PageIcon size={15} aria-hidden="true" />{page.label}</span></th>
                      {ROLES.map((role) => {
                        const level = accessLevel(role, page.area);
                        const Icon = LEVEL_ICONS[level] ?? Minus;
                        return (
                          <td key={role.id} className={`is-${level ?? "none"}`}>
                            <span className="access-mark"><Icon size={13} aria-hidden="true" /></span>
                            <span className="visually-hidden">{LEVEL_LABELS[level] ?? "No access"}</span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>

        {/* Phones: five role columns do not fit, so each role lists its pages instead. */}
        <ul className="access-by-role">
          {ROLES.filter((role) => !roleFilter || role.id === roleFilter).map((role) => (
            <li key={role.id} data-role={role.id}>
              <div className="access-by-role-head">
                <span className="access-role"><i aria-hidden="true" />{role.label}</span>
                <span className="access-role-count">{plural(countByRole[role.id] ?? 0, "person", "people")}</span>
              </div>
              <p>{role.description}</p>
              <RolePages role={role} />
            </li>
          ))}
        </ul>
      </Card>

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
