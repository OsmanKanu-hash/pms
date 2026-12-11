import { ROLES } from "@shared/permissions.js";
import FormButtons from "../../components/FormButtons.jsx";

// Adds a team member, or edits one. The email is the sign-in name and cannot
// be changed afterwards; leave the password blank when editing to keep it.
export default function UserForm({ form, onSubmit, isSaving }) {
  const { values, field, isEditing } = form;
  return (
    <form className="user-form" onSubmit={onSubmit}>
      <label>
        Team member name
        <input value={values.name} onChange={field("name")} placeholder="e.g. Mariama Conteh" required />
      </label>
      <label>
        Email (used to sign in)
        <input type="email" value={values.email} onChange={field("email")} placeholder="name@example.com" required disabled={isEditing} />
      </label>
      <label>
        {isEditing ? "New password (optional)" : "Password"}
        <input
          type="password"
          value={values.password}
          onChange={field("password")}
          placeholder={isEditing ? "Leave blank to keep the current one" : "At least 8 characters"}
          minLength={8}
          required={!isEditing}
          autoComplete="new-password"
        />
      </label>
      <label>
        Role
        <select value={values.role} onChange={field("role")}>
          {ROLES.map((role) => (
            <option key={role.id} value={role.id}>
              {role.label}
            </option>
          ))}
        </select>
      </label>
      <FormButtons isEditing={isEditing} isSaving={isSaving} addLabel="Add team member" saveLabel="Save team member" onCancel={form.reset} />
    </form>
  );
}
