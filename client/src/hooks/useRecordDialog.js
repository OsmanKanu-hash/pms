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
// A field the server refuses shows its message beside it, in editor.fieldErrors,
// just like a failed check. editor.formError is any other answer from the server
// while the dialog is open, shown at the top of the form;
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

// The errors without one field's.
function withoutError(errors, name) {
  const { [name]: _cleared, ...rest } = errors;
  return rest;
}

// The server's messages by form field. A problem inside a list ("ingredients.0.name")
// belongs to the list's field. Fields the form does not have are left out.
function serverFieldErrors(details, values) {
  const errors = {};
  for (const { field, message } of details) {
    const name = String(field ?? "").split(".")[0];
    if (Object.hasOwn(values, name)) errors[name] ??= message;
  }
  return errors;
}

export function useRecordDialog({ mutations, createEmpty, validate = () => ({}), toPayload, messages }) {
  const toast = useToast();
  const form = useCrudForm(createEmpty);
  const [isOpen, setIsOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const { save, remove, error, errorDetails = [], clearError, isSaving } = mutations;
  const refused = isOpen ? serverFieldErrors(errorDetails, form.values) : {};
  const isBesideField = Object.keys(refused).length > 0;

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
    const formElement = event.currentTarget; // React clears it once the save is awaited
    const errors = Object.fromEntries(Object.entries(validate(form.values, form.isEditing)).filter(([, message]) => message));
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      focusFirstInvalid(formElement);
      return;
    }

    const wasEditing = form.isEditing;
    const saved = await save(form.editingId, toPayload(form.values, wasEditing));
    if (saved) {
      close();
      toast.success(wasEditing ? messages.updated : messages.created);
    } else {
      focusFirstInvalid(formElement);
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
      setFieldErrors((current) => withoutError(current, name));
    };
  }

  // Sets a value that does not come from an input event (e.g. a list of rows).
  function setValue(name, value) {
    form.setField(name, value);
    clearError();
    setFieldErrors((current) => withoutError(current, name));
  }

  return {
    values: form.values,
    editingId: form.editingId,
    isEditing: form.isEditing,
    isOpen,
    isSaving,
    fieldErrors: { ...refused, ...fieldErrors },
    field,
    setValue,
    formError: isOpen && !isBesideField ? error : "",
    pageError: isOpen ? "" : error,
    openCreate,
    openEdit,
    close,
    submit,
    removeRecord,
  };
}
