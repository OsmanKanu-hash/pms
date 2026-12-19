// Inline message box. tone: "info" | "success" | "warning" | "error".
import { TriangleAlert, CircleCheck, Info, CircleX } from "lucide-react";

const icons = { info: Info, success: CircleCheck, warning: TriangleAlert, error: CircleX };

export default function Notice({ tone = "info", children }) {
  if (!children) return null;
  const Icon = icons[tone] ?? Info;
  return (
    <div className={`notice ${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon size={18} aria-hidden="true" />
      <div className="notice-text">{children}</div>
    </div>
  );
}
