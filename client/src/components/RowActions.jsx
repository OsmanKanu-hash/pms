// Edit and delete buttons for one row. Delete always asks for confirmation.
// label names the record for screen readers: label="Layers batch" reads "Edit Layers batch".
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import ConfirmDialog from "./ConfirmDialog.jsx";

export default function RowActions({ onEdit, onDelete, confirmTitle, confirmMessage, confirmLabel, label = "record" }) {
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <div className="row-actions">
      {onEdit && (
        <button type="button" onClick={onEdit} aria-label={`Edit ${label}`} title="Edit">
          <Pencil size={16} aria-hidden="true" />
        </button>
      )}
      {onDelete && (
        <button className="danger" type="button" onClick={() => setIsConfirming(true)} aria-label={`Delete ${label}`} title="Delete">
          <Trash2 size={16} aria-hidden="true" />
        </button>
      )}
      {isConfirming && (
        <ConfirmDialog
          title={confirmTitle}
          message={confirmMessage}
          confirmLabel={confirmLabel}
          onCancel={() => setIsConfirming(false)}
          onConfirm={() => {
            setIsConfirming(false);
            onDelete();
          }}
        />
      )}
    </div>
  );
}
