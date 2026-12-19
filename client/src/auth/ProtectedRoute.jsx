// Guards a route. Without `area` it only requires being signed in; with `area`
// it also requires read access, and sends everyone else to the dashboard.
import { Navigate } from "react-router-dom";
import Notice from "../components/Notice.jsx";
import { BrandMark } from "../layout/Sidebar.jsx";
import { useAuth } from "./AuthContext.jsx";

export default function ProtectedRoute({ area, children }) {
  const { user, isLoading, loadError, canRead } = useAuth();

  if (isLoading) {
    return (
      <div className="page-loading" role="status">
        <BrandMark />
        <span>Loading the farm…</span>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="page-loading">
        <Notice tone="error">{loadError.message}</Notice>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (area && !canRead(area)) return <Navigate to="/" replace />;
  return children;
}
