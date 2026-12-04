import { Component, type ErrorInfo, type ReactNode, useState } from "react";
import AnalyticsDashboard from "./pages/AnalyticsDashboard";
import LoginPage, { type LoginSubmission } from "./pages/LoginPage";
import RoomDashboard from "./pages/RoomDashboard";
import TimetableDashboard from "./pages/TimetableDashboard";
import { ThemeToggle } from "./components/ui";
import { canAccessScreen, type Screen } from "./auth/rbac";
import { createDemoSession } from "./auth/session";
import { useSessionContext } from "./auth/SessionContext";

class AnalyticsBoundary extends Component<
  { children: ReactNode; onBack: () => void; onLogout: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Analytics Dashboard could not render.", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="app-shell dashboard-shell analytics-shell">
        <header className="dashboard-header analytics-header">
          <div className="boundary-theme-toggle">
            <ThemeToggle />
          </div>
          <div className="app-brand">
            <img src="/utm-logo.png" alt="UTM" />
            <span>
              <small>FACULTY OF COMPUTING</small>
              <strong>Timetable Analytics</strong>
            </span>
          </div>
          <div className="page-intro analytics-intro">
            <div>
              <p>ACADEMIC WORKLOAD OVERVIEW</p>
              <h1>Timetable Analytics</h1>
              <span>Understand your workload and make better use of your time.</span>
            </div>
          </div>
        </header>
        <div className="dashboard-content analytics-content">
          <section className="analytics-empty analytics-recovery" role="alert">
            <strong>Analytics data is not available yet.</strong>
            <p>
              An unexpected analytics error occurred. Your timetable and login session are still
              safe.
            </p>
            <button type="button" onClick={this.props.onBack}>
              Return to Timetable
            </button>
            <button type="button" className="secondary-action" onClick={this.props.onLogout}>
              Logout
            </button>
          </section>
        </div>
      </main>
    );
  }
}

export default function App() {
  const { session, startSession, endSession } = useSessionContext();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [screen, setScreen] = useState<Screen>("timetable");

  async function handleLogin(submission: LoginSubmission) {
    setError("");

    if (!submission.demoMode) {
      // Real credentials are never sent: TTMS only offers authentication over
      // unencrypted HTTP, and no secure, approved alternative is available yet.
      setError(
        "Live TTMS authentication is currently unavailable. Enable Demo Mode to explore the application safely.",
      );
      return;
    }

    setLoading(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 650));
      const result = createDemoSession(submission.role, submission.identifier, {
        remembered: submission.rememberMe,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setScreen("timetable");
      startSession(result.session);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    endSession();
    setScreen("timetable");
    setError("");
  }

  if (!session) {
    return <LoginPage loading={loading} authenticationError={error} onLogin={handleLogin} />;
  }

  const safeScreen = canAccessScreen(session.principal.role, screen) ? screen : "timetable";
  const navigation = { onNavigate: setScreen, onLogout: handleLogout };

  // Pages are keyed by session id so a new sign-in never inherits the previous
  // user's filters, search text or open dialogs.
  if (safeScreen === "analytics") {
    return (
      <AnalyticsBoundary
        key={session.id}
        onBack={() => setScreen("timetable")}
        onLogout={handleLogout}
      >
        <AnalyticsDashboard {...navigation} />
      </AnalyticsBoundary>
    );
  }

  if (safeScreen === "rooms") {
    return <RoomDashboard key={session.id} {...navigation} />;
  }

  return <TimetableDashboard key={session.id} {...navigation} />;
}
