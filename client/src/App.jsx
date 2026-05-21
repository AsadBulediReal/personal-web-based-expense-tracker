import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./layouts/AppLayout.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import { useAuthStore } from "./store/authStore.js";

const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage.jsx"));
const BudgetsPage = lazy(() => import("./pages/BudgetsPage.jsx"));
const CalendarPage = lazy(() => import("./pages/CalendarPage.jsx"));
const DashboardPage = lazy(() => import("./pages/DashboardPage.jsx"));
const ExpensesPage = lazy(() => import("./pages/ExpensesPage.jsx"));
const SettingsPage = lazy(() => import("./pages/SettingsPage.jsx"));

function PrivateRoute({ children }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    window.addEventListener("expense-tracker-auth-expired", logout);
    return () => window.removeEventListener("expense-tracker-auth-expired", logout);
  }, [logout]);

  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <AppLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<LazyPage><DashboardPage /></LazyPage>} />
        <Route path="expenses" element={<LazyPage><ExpensesPage /></LazyPage>} />
        <Route path="budgets" element={<LazyPage><BudgetsPage /></LazyPage>} />
        <Route path="analytics" element={<LazyPage><AnalyticsPage /></LazyPage>} />
        <Route path="calendar" element={<LazyPage><CalendarPage /></LazyPage>} />
        <Route path="settings" element={<LazyPage><SettingsPage /></LazyPage>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function LazyPage({ children }) {
  return (
    <Suspense fallback={<div className="rounded border border-slate-200 bg-white p-5 text-sm text-slate-500 shadow-soft">Loading view</div>}>
      {children}
    </Suspense>
  );
}
