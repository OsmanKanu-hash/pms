// Small-screen navigation: a top bar with the brand, a bottom tab bar with the
// most-used pages, and a "More" sheet with every other page and sign-out.
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Egg, Home, LogOut, Menu, Syringe, X } from "lucide-react";
import { useAuth } from "../auth/AuthContext.jsx";
import { brand, groupedPages } from "../lib/navigation.js";
import { BrandMark, UserSummary } from "./Sidebar.jsx";

// The pages people open most from a phone: daily recording happens here.
const tabs = [
  { path: "/", label: "Dashboard", area: "dashboard", icon: Home },
  { path: "/eggs", label: "Eggs", area: "eggs", icon: Egg },
  { path: "/vaccines", label: "Vaccines", area: "vaccines", icon: Syringe },
];

export default function MobileNav() {
  const { user, role, canRead, logout } = useAuth();
  const { pathname } = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const closeRef = useRef(null);

  const visibleTabs = tabs.filter((tab) => canRead(tab.area));
  const moreGroups = groupedPages(canRead)
    .map((group) => ({ ...group, pages: group.pages.filter((page) => !visibleTabs.some((tab) => tab.path === page.path)) }))
    .filter((group) => group.pages.length > 0);
  const isMoreActive = moreGroups.some((group) => group.pages.some((page) => page.path === pathname));

  // Close the sheet when the page changes, and on Escape.
  useEffect(() => setMoreOpen(false), [pathname]);
  useEffect(() => {
    if (!moreOpen) return undefined;
    closeRef.current?.focus();
    const onKeyDown = (event) => { if (event.key === "Escape") setMoreOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  return (
    <>
      <header className="mobile-topbar">
        <BrandMark />
        <strong>{brand.name}</strong>
      </header>

      <nav className="mobile-tabbar" aria-label="Main navigation">
        {visibleTabs.map(({ path, label, icon: Icon }) => (
          <NavLink key={path} className="mobile-tab" to={path} end={path === "/"}>
            <Icon size={20} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={`mobile-tab ${isMoreActive ? "active" : ""}`}
          aria-expanded={moreOpen}
          aria-controls="mobile-more-sheet"
          onClick={() => setMoreOpen((open) => !open)}
        >
          <Menu size={20} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {moreOpen && (
        <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setMoreOpen(false); }}>
          <section className="mobile-sheet" id="mobile-more-sheet" role="dialog" aria-modal="true" aria-labelledby="mobile-more-title">
            <header className="mobile-sheet-header">
              <h2 id="mobile-more-title">All pages</h2>
              <button ref={closeRef} type="button" className="icon-button" aria-label="Close menu" onClick={() => setMoreOpen(false)}>
                <X size={18} aria-hidden="true" />
              </button>
            </header>
            <nav className="mobile-sheet-nav" aria-label="All pages">
              {moreGroups.map((group) => (
                <div className="nav-group" key={group.id}>
                  <p className="nav-group-label">{group.label}</p>
                  <ul>
                    {group.pages.map(({ path, label, icon: Icon }) => (
                      <li key={path}>
                        <NavLink className="nav-link" to={path} end={path === "/"}>
                          <Icon size={18} aria-hidden="true" />
                          <span>{label}</span>
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
            <footer className="mobile-sheet-footer">
              <UserSummary user={user} role={role} />
              <button className="secondary-button" type="button" onClick={logout}>
                <LogOut size={16} aria-hidden="true" />
                Sign out
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}
