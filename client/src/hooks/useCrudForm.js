// Form state shared by every add/edit screen.
//
//   const form = useCrudForm(() => ({ date: today(), eggs: "" }));
//   <input value={form.values.eggs} onChange={form.field("eggs")} />
//   form.startEdit(record.id, { date: record.recordedOn, eggs: String(record.eggs) });
//   form.reset();   // after saving, or when the user cancels the edit
import { useCallback, useState } from "react";

export function useCrudForm(createEmptyValues) {
  const [values, setValues] = useState(createEmptyValues);
  const [editingId, setEditingId] = useState(null);

  const setField = useCallback((name, value) => {
    setValues((current) => ({ ...current, [name]: value }));
  }, []);

  // Returns an onChange handler for one input.
  const field = useCallback((name) => (event) => setField(name, event.target.value), [setField]);

  const startEdit = useCallback((id, nextValues) => {
    setEditingId(id);
    setValues(nextValues);
  }, []);

  const reset = useCallback(() => {
    setEditingId(null);
    setValues(createEmptyValues());
    // createEmptyValues is a fresh function on every render; it never needs to re-create reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { values, setValues, setField, field, editingId, isEditing: editingId !== null, startEdit, reset };
}
