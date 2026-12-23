// "Are you sure?" dialog. Rendered only while a delete is waiting for an answer.
// Cancel has focus first, so pressing Enter by reflex does not delete.
// For a warning that is not about deleting, pass tone="primary" for a green button.
import { useRef } from "react";
import Dialog from "./Dialog.jsx";

export default function ConfirmDialog({ title = "Delete this record?", message, confirmLabel = "Delete", tone = "danger", onConfirm, onCancel }) {
  const cancelRef = useRef(null);

  return (
    <Dialog open title={title} onClose={onCancel} role="alertdialog" size="sm" initialFocusRef={cancelRef}>
      {message && <p className="dialog-message">{message}</p>}
      <div className="dialog-actions">
        <button className="secondary-button" type="button" onClick={onCancel} ref={cancelRef}>
          Cancel
        </button>
        <button className={tone === "primary" ? "primary-button" : "danger-button"} type="button" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
