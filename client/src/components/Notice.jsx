// Inline message box. tone: "info" | "success" | "warning" | "error".
export default function Notice({ tone = "info", children }) {
  if (!children) return null;
  return (
    <p className={`notice ${tone}`} role={tone === "error" ? "alert" : "status"}>
      {children}
    </p>
  );
}
