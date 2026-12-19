// Everything an add / edit dialog needs: form values, field errors, opening
// and closing, saving with a confirmation toast, and deleting.
//
//   const editor = useRecordDialog({
//     mutations: useEggMutations(),
//     createEmpty: () => ({ batchId: "", recordedOn: today(), eggs: "" }),
//     validate: (values) => ({ eggs: values.eggs === "" ? "Enter the number of eggs." : undefined }),
//     toPayload: (values, isEditing) => ({ ...values, eggs: Number(values.eggs) }),
//     messages: { created: "Eggs recorded.", updated: "Record saved.", removed: "Record deleted." },
//   });
//
// validate(values, isEditing) returns { field: message }; empty messages are ignored.
// editor.formError is the server's answer while the dialog is open;
// editor.pageError is a failed delete, shown on the page.
import { useState } from "react";
import { useToast } from "../components/Toast.jsx";
import { useCrudForm } from "./useCrudForm.js";

// After a failed check, move focus to the first field marked invalid, so
// keyboard and screen reader users land on the problem. Waits a frame for
// React to mark the fields.
export function focusFirstInvalid(form) {
  requestAnimationFrame(() => form?.querySelector("[aria-invalid=\"true\"]")?.focus());
}

export function useRecordDialog({ mutations, createEmpty, validate = () => ({}), toPayload, messages }) {
  const toast = useToast();
  const form = useCrudForm(createEmpty);
  const [isOpen, setIsOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const { save, remove, error, clearError, isSaving } = mutations;

  function prepare() {
    setFieldErrors({});
    clearError();
    setIsOpen(true);
  }

  function openCreate(initialValues) {
    form.reset();
    if (initialValues) form.setValues((current) => ({ ...current, ...initialValues }));
    prepare();
  }

  function openEdit(id, values) {
    form.startEdit(id, values);
    prepare();
  }

  function close() {
    form.reset();
    setFieldErrors({});
    clearError();
    setIsOpen(false);
  }

  async function submit(event) {
    event.preventDefault();
    const errors = Object.fromEntries(Object.entries(validate(form.values, form.isEditing)).filter(([, message]) => message));
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      focusFirstInvalid(event.currentTarget);
      return;
    }

    const wasEditing = form.isEditing;
    const saved = await save(form.editingId, toPayload(form.values, wasEditing));
    if (saved) {
      close();
      toast.success(wasEditing ? messages.updated : messages.created);
    }
  }

  async function removeRecord(id) {
    if (form.editingId === id) form.reset();
    if (await remove(id)) toast.success(messages.removed);
  }

  // onChange for one field: updates the value and clears that field's error.
  function field(name) {
    return (event) => {
      form.field(name)(event);
      clearError();
      setFieldErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
    };
  }

  // Sets a value that does not come from an input event (e.g. a list of rows).
  function setValue(name, value) {
    form.setField(name, value);
    clearError();
    setFieldErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  }

  return {
    values: form.values,
    editingId: form.editingId,
    isEditing: form.isEditing,
    isOpen,
    isSaving,
    fieldErrors,
    field,
    setValue,
    formError: isOpen ? error : "",
    pageError: isOpen ? "" : error,
    openCreate,
    openEdit,
    close,
    submit,
    removeRecord,
  };
}
