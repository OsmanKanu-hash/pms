// The submit button of an add/edit form, plus "Cancel edit" while editing.
import { Plus, Save, X } from "lucide-react";

export default function FormButtons({ isEditing, isSaving, addLabel, saveLabel, onCancel }) {
  return (
    <>
      <button type="submit" disabled={isSaving}>
        {isSaving ? <Save size={18} aria-hidden="true" /> : isEditing ? <Save size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
        {isSaving ? "Saving…" : isEditing ? saveLabel : addLabel}
      </button>
      {isEditing && (
        <button className="secondary-button" type="button" onClick={onCancel}>
          <X size={18} />
          Cancel edit
        </button>
      )}
    </>
  );
}
