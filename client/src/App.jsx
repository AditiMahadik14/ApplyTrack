import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/AppShell.jsx";
import { AppContext } from "./context/AppContext.jsx";
import { getAnalyticsOverview } from "./api/client.js";
import ApplicationsPage from "./pages/ApplicationsPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";

export default function App() {
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  const refreshAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError("");
    try {
      setAnalytics(await getAnalyticsOverview());
    } catch (error) {
      setAnalyticsError(error.message);
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  const notify = useCallback((message) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(""), 3800);
  }, []);

  useEffect(() => {
    void refreshAnalytics();
    return () => window.clearTimeout(toastTimer.current);
  }, [refreshAnalytics]);

  const contextValue = {
    analytics,
    analyticsLoading,
    analyticsError,
    refreshAnalytics,
    notify
  };

  return (
    <AppContext.Provider value={contextValue}>
      <AppShell toast={toast} onDismissToast={() => setToast("")}>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </AppContext.Provider>
  );
}
