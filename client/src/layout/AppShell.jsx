// The frame around every signed-in page: sidebar (desktop) or top bar and tab
// bar (mobile), the page header, then the current page in <Outlet />.
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import MobileNav from "./MobileNav.jsx";
import { PageActionsContext } from "./PageActions.jsx";
import Sidebar from "./Sidebar.jsx";
import Topbar from "./Topbar.jsx";
import { brand, pageForPath } from "../lib/navigation.js";

// Pages that draw their own header instead of the shared one. Analysis starts
// straight with its totals, so its heading is for screen readers only.
const pagesWithOwnHeader = new Set(["/analysis"]);

export default function AppShell() {
  const { pathname } = useLocation();
  const [actionsSlot, setActionsSlot] = useState(null);
  const showHeader = !pagesWithOwnHeader.has(pathname);

  const isFirstPage = useRef(true);

  // On each page: name the browser tab after it and start at the top. After
  // moving to another page, focus its heading so screen readers announce it
  // (not on the first page load, where focus should stay at the start).
  useEffect(() => {
    document.title = `${pageForPath(pathname).label} · ${brand.name}`;
    window.scrollTo({ top: 0 });
    if (isFirstPage.current) {
      isFirstPage.current = false;
      return;
    }
    document.querySelector(".page-header h1")?.focus({ preventScroll: true });
  }, [pathname]);

  return (
    <PageActionsContext.Provider value={actionsSlot}>
      <div className="app-layout">
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Sidebar />
        <MobileNav />
        <main className="app-content" id="main-content" tabIndex={-1}>
          <div className="app-content-inner">
            {showHeader && <Topbar actionsRef={setActionsSlot} />}
            <div className="page-panel">
              <Outlet />
            </div>
          </div>
        </main>
      </div>
    </PageActionsContext.Provider>
  );
}
