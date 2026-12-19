// A labelled form control with its hint or error underneath. It connects the
// label, hint and error to the control for screen readers, so a form only
// writes the control itself:
//
//   <Field label="Number of birds" error={errors.count} hint="Use 0 for day-old chicks.">
//     <input type="number" value={values.count} onChange={field("count")} />
//   </Field>
//
// prefix puts a fixed unit inside the start of the box, e.g. prefix="Le".
// action puts a small button inside the end of the box, e.g. show password.
// full makes the field span both columns of .form-fields.
import { cloneElement, useId } from "react";

export default function Field({ label, error, hint, prefix, action, full = false, children }) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error || hint;

  const control = cloneElement(children, {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": message ? messageId : undefined,
    className: [children.props.className, error && "input-error"].filter(Boolean).join(" ") || undefined,
  });

  return (
    <div className={`field ${full ? "full" : ""}`.trim()}>
      <label className="field-label" htmlFor={id}>{label}</label>
      {prefix || action ? (
        <div className={[prefix && "input-prefix", action && "input-action"].filter(Boolean).join(" ")}>
          {prefix && <span aria-hidden="true">{prefix}</span>}
          {control}
          {action}
        </div>
      ) : control}
      {message && (
        <span id={messageId} className={error ? "form-field-error" : "form-hint"}>{message}</span>
      )}
    </div>
  );
}
