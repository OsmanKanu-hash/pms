// Add / edit form for an income or expenditure record, shown in a dialog.
// editor comes from useRecordDialog. knownTypes are types already used,
// offered as suggestions so the same type is written the same way each time.
import { EARLIEST_DATE } from "@shared/validation.js";
import Field from "../../components/Field.jsx";
import FormActions from "../../components/FormActions.jsx";
import Notice from "../../components/Notice.jsx";
import { today } from "../../lib/format.js";

export default function TransactionForm({ editor, labels, knownTypes }) {
  const { values, field, fieldErrors: errors } = editor;
  const listId = `known-${labels.kind}-types`;

  return (
    <form onSubmit={editor.submit} noValidate>
      <Notice tone="error">{editor.formError}</Notice>
      <div className="form-fields">
        <Field label={labels.typeLabel} error={errors.category} hint="Pick a type used before, or type a new one." full>
          <input list={listId} maxLength={120} placeholder={labels.placeholder} value={values.category} onChange={field("category")} />
        </Field>
        <datalist id={listId}>
          {knownTypes.map((type) => <option key={type} value={type} />)}
        </datalist>
        <Field label="Date" error={errors.recordedOn}>
          <input type="date" min={EARLIEST_DATE} max={today()} value={values.recordedOn} onChange={field("recordedOn")} />
        </Field>
        <Field label="Amount" error={errors.amount} prefix="Le">
          <input type="number" min="0.01" step="0.01" inputMode="decimal" placeholder="0.00" value={values.amount} onChange={field("amount")} />
        </Field>
      </div>
      <FormActions onCancel={editor.close} isSaving={editor.isSaving} submitLabel={editor.isEditing ? "Save changes" : labels.recordAction} />
    </form>
  );
}
