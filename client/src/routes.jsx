// Every URL in the app and the page it shows. ProtectedRoute checks sign-in
// and the read permission for the page's area.
import { Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./auth/LoginPage.jsx";
import ProtectedRoute from "./auth/ProtectedRoute.jsx";
import TeamPage from "./features/access/TeamPage.jsx";
import AuditLogPage from "./features/audit/AuditLogPage.jsx";
import AnalysisPage from "./features/analysis/AnalysisPage.jsx";
import BirdsPage from "./features/birds/BirdsPage.jsx";
import DashboardPage from "./features/dashboard/DashboardPage.jsx";
import EggsPage from "./features/eggs/EggsPage.jsx";
import FeedingPage from "./features/feeding/FeedingPage.jsx";
import FinancePage from "./features/finance/FinancePage.jsx";
import FormulaPage from "./features/formulas/FormulaPage.jsx";
import MortalityPage from "./features/mortality/MortalityPage.jsx";
import NotesPage from "./features/notes/NotesPage.jsx";
import VaccinesPage from "./features/vaccines/VaccinesPage.jsx";
import AppShell from "./layout/AppShell.jsx";

const guarded = (area, page) => <ProtectedRoute area={area}>{page}</ProtectedRoute>;

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={guarded("dashboard", <DashboardPage />)} />
        <Route path="/analysis" element={guarded("analysis", <AnalysisPage />)} />
        <Route path="/finance" element={guarded("income", <FinancePage />)} />
        {/* The old Income and Expenditures pages open Finance on that view, so links and bookmarks keep working. */}
        <Route path="/income" element={<Navigate to="/finance?type=income" replace />} />
        <Route path="/expenditure" element={<Navigate to="/finance?type=expense" replace />} />
        <Route path="/birds" element={guarded("birds", <BirdsPage />)} />
        <Route path="/eggs" element={guarded("eggs", <EggsPage />)} />
        <Route path="/mortality" element={guarded("mortality", <MortalityPage />)} />
        <Route path="/vaccines" element={guarded("vaccines", <VaccinesPage />)} />
        <Route path="/feeding" element={guarded("feeding", <FeedingPage />)} />
        <Route path="/formula" element={guarded("formula", <FormulaPage />)} />
        <Route path="/notes" element={guarded("notes", <NotesPage />)} />
        <Route path="/team" element={guarded("access", <TeamPage />)} />
        <Route path="/audit-log" element={guarded("audit", <AuditLogPage />)} />
        {/* The page used to be Role Access at /access; old links and bookmarks open Team. */}
        <Route path="/access" element={<Navigate to="/team" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
