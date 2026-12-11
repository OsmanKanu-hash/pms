// "Are you sure?" dialog. Rendered only while a delete is waiting for an answer.
import { useEffect, useRef } from "react";

export default function ConfirmDialog({ title = "Delete this record?", message, confirmLabel = "Delete", onConfirm, onCancel }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div className="dialog" role="alertdialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <h3>{title}</h3>
        {message && <p>{message}</p>}
        <div className="dialog-actions">
          <button className="secondary-button" type="button" onClick={onCancel} ref={cancelRef}>
            Cancel
          </button>
          <button className="danger-button" type="button" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
