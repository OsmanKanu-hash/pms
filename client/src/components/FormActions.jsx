// Cancel and submit at the foot of a dialog form.
//   <FormActions onCancel={close} isSaving={isSaving} submitLabel={isEditing ? "Save changes" : "Record eggs"} />
export default function FormActions({ onCancel, isSaving, submitLabel }) {
  return (
    <div className="form-actions">
      <button className="secondary-button" type="button" onClick={onCancel} disabled={isSaving}>Cancel</button>
      <button className="primary-button" type="submit" disabled={isSaving}>{isSaving ? "Saving…" : submitLabel}</button>
    </div>
  );
}
