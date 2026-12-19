// A modal window. Rendered only while open. Moves focus inside, keeps Tab
// inside, closes on Escape and on a click outside (unless dismissible is
// false, e.g. while saving), and returns focus to where it was on close.
//
//   <Dialog open={open} title="Record new birds" description="…" onClose={close}>…form…</Dialog>
//
// role="alertdialog" is for confirmations; it has no close button, so the
// content must offer Cancel. initialFocusRef picks the element focused first;
// otherwise it is the first field or button in the body.
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Dialog({ open, title, description, onClose, children, size = "md", role = "dialog", dismissible = true, initialFocusRef }) {
  const panelRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  // Kept in refs so the effect below runs once per opening, not on every render.
  const onCloseRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);
  onCloseRef.current = onClose;
  dismissibleRef.current = dismissible;

  useEffect(() => {
    if (!open) return undefined;
    const panel = panelRef.current;
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const firstInBody = panel.querySelector(`.dialog-body :is(${FOCUSABLE})`);
    (initialFocusRef?.current ?? firstInBody ?? panel).focus();

    function onKeyDown(event) {
      if (event.key === "Escape" && dismissibleRef.current) {
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...panel.querySelectorAll(FOCUSABLE)];
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
    // initialFocusRef is read once when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && dismissibleRef.current) onCloseRef.current();
      }}
    >
      <div
        ref={panelRef}
        className={`dialog dialog-${size}`}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
      >
        <header className="dialog-header">
          <div className="dialog-header-text">
            <h2 className="dialog-title" id={titleId}>{title}</h2>
            {description && <p className="dialog-description" id={descriptionId}>{description}</p>}
          </div>
          {role !== "alertdialog" && (
            <button type="button" className="icon-button dialog-close" aria-label="Close" disabled={!dismissible} onClick={onClose}>
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </header>
        <div className="dialog-body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
