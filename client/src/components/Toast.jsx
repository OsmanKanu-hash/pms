// Short confirmations that appear in the corner and fade on their own:
//
//   const toast = useToast();
//   toast.success("Batch registered.");
//
// ToastProvider wraps the app in App.jsx.
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { CircleCheck, Info, X, CircleX } from "lucide-react";

const ToastContext = createContext(null);
const icons = { success: CircleCheck, error: CircleX, info: Info };
const VISIBLE_MS = 4000;
const MAX_TOASTS = 3;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);
  const show = useCallback((message, tone) => {
    const id = ++nextId.current;
    setToasts((current) => [...current.slice(-(MAX_TOASTS - 1)), { id, message, tone }]);
    window.setTimeout(() => dismiss(id), VISIBLE_MS);
  }, [dismiss]);

  const api = useMemo(() => ({
    success: (message) => show(message, "success"),
    error: (message) => show(message, "error"),
    info: (message) => show(message, "info"),
  }), [show]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-live="polite">
        {toasts.map(({ id, message, tone }) => {
          const Icon = icons[tone];
          return (
            <div key={id} className={`toast ${tone}`} role={tone === "error" ? "alert" : "status"}>
              <Icon size={18} aria-hidden="true" />
              <span className="toast-message">{message}</span>
              <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => dismiss(id)}>
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error("useToast must be used inside ToastProvider");
  return toast;
}
