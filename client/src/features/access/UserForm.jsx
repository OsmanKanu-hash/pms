// Add / edit form for a team member, shown in the Team page dialog.
// The email is the sign-in name and cannot be changed afterwards; leave the
// password blank when editing to keep the current one.
import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { ROLES, getRole } from "@shared/permissions.js";
import Field from "../../components/Field.jsx";
import FormActions from "../../components/FormActions.jsx";
import Notice from "../../components/Notice.jsx";
import Select from "../../components/Select.jsx";
import RolePages from "./RolePages.jsx";

export default function UserForm({ editor, isSelf }) {
  const { values, field, fieldErrors: errors, isEditing } = editor;
  const [showPassword, setShowPassword] = useState(false);
  const role = getRole(values.role);

  const passwordHint = isEditing
    ? isSelf ? "Leave blank to keep your password. Changing it signs you out." : "Leave blank to keep their current password."
    : "At least 8 characters, with a letter and a number. Give it to them in person.";
  const roleHint = isSelf && isEditing ? "Changing your own role signs you out." : role?.description;

  return (
    <form onSubmit={editor.submit} noValidate>
      <Notice tone="error">{editor.formError}</Notice>
      <div className="form-fields">
        <Field label="Name" error={errors.name} full>
          <input value={values.name} onChange={field("name")} maxLength={120} autoComplete="off" placeholder="e.g. Mariama Conteh" />
        </Field>
        <Field label="Email" error={errors.email} hint={isEditing ? "Used to sign in. It cannot be changed." : "Used to sign in."} full>
          <input type="email" inputMode="email" value={values.email} onChange={field("email")} maxLength={200} autoComplete="off" disabled={isEditing} placeholder="name@example.com" />
        </Field>
        <Field
          label={isEditing ? "New password" : "Password"}
          error={errors.password}
          hint={passwordHint}
          full
          action={
            <button className="icon-button" type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword((shown) => !shown)}>
              {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
          }
        >
          <input type={showPassword ? "text" : "password"} value={values.password} onChange={field("password")} maxLength={200} autoComplete="new-password" />
        </Field>
        <Field label="Role" error={errors.role} hint={roleHint} full>
          <Select label="Role" value={values.role} onChange={field("role")} options={ROLES.map((item) => ({ value: item.id, label: item.label }))} />
        </Field>
        {role && (
          <div className="full role-preview">
            <span className="role-preview-label">{isSelf && isEditing ? "With this role you open" : "With this role they open"}</span>
            <RolePages role={role} />
          </div>
        )}
      </div>
      <FormActions onCancel={editor.close} isSaving={editor.isSaving} submitLabel={isEditing ? "Save changes" : "Add team member"} />
    </form>
  );
}
