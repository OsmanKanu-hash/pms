// Edit and delete buttons for one row. Delete always asks for confirmation.
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import ConfirmDialog from "./ConfirmDialog.jsx";

export default function RowActions({ onEdit, onDelete, confirmTitle, confirmMessage, confirmLabel }) {
  const [isConfirming, setIsConfirming] = useState(false);

  return (
    <div className="row-actions">
      {onEdit && (
        <button type="button" onClick={onEdit} aria-label="Edit record" title="Edit record">
          <Pencil size={16} />
        </button>
      )}
      {onDelete && (
        <button className="danger" type="button" onClick={() => setIsConfirming(true)} aria-label="Delete record" title="Delete record">
          <Trash2 size={16} />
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
