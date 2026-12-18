// The frame around every signed-in page. <Outlet /> is the current page.
import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import MetricsBar from "./MetricsBar.jsx";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";

export default function AppShell() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <main className={`app-shell ${pathname === "/birds" ? "birds-app-shell" : ""}`}>
      <Sidebar />
      <section className="workspace">
        {pathname !== "/birds" && <Topbar />}
        {pathname !== "/birds" && <MetricsBar />}
        <div className="page-panel">
          <Outlet />
        </div>
      </section>
    </main>
  );
}
