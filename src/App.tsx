import { Component, type ErrorInfo, type ReactNode, useState } from "react";
import AnalyticsDashboard from "./pages/AnalyticsDashboard";
import LoginPage, { type LoginSubmission } from "./pages/LoginPage";
import RoomDashboard from "./pages/RoomDashboard";
import TimetableDashboard from "./pages/TimetableDashboard";
import type { UserRole } from "./types/timetable";
import { ThemeToggle } from "./components/ui";
import { canAccessScreen } from "./auth/rbac";
import { resolveDemoPrincipal } from "./data/demoTimetable";

type DemoSession = {
  id: string;
  role: UserRole;
  principalId: string;
  displayName: string;
  createdAt: number;
};

function createDemoSessionId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  // Some Android WebViews and older Samsung Internet versions do not expose
  // randomUUID. Demo sessions are memory-only, so a non-cryptographic fallback
  // is sufficient and avoids aborting the login click handler.
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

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
  const [role, setRole] = useState<UserRole>("student");
  const [username, setUsername] = useState("");
  const [demoMode, setDemoMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [demoSession, setDemoSession] = useState<DemoSession | null>(null);
  const [authenticatedScreen, setAuthenticatedScreen] = useState<
    "timetable" | "analytics" | "rooms"
  >("timetable");

  async function handleLogin(submission: LoginSubmission) {
    setError("");
    setRole(submission.role);
    setUsername(submission.identifier);
    setDemoMode(submission.demoMode);

    setLoading(true);
    try {
      if (submission.demoMode) {
        await new Promise((resolve) => window.setTimeout(resolve, 650));
        const principal = resolveDemoPrincipal(submission.role, submission.identifier);
        setUsername(principal.displayName);
        setDemoSession({
          id: createDemoSessionId(),
          role: principal.role,
          principalId: principal.id,
          displayName: principal.displayName,
          createdAt: Date.now(),
        });
        setAuthenticatedScreen("timetable");
        setAuthenticated(true);
        return;
      }

      // Real credentials must never be sent until a secure server-side TTMS
      // authentication flow is available and its response contract is verified.
      setError(
        "Live TTMS authentication is currently unavailable. Enable Demo Mode to explore the application safely.",
      );
    } catch {
      setError(
        "Unable to reach the authentication service. Your credentials were not stored. Try Demo Mode.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    setAuthenticated(false);
    setDemoSession(null);
    setAuthenticatedScreen("timetable");
    setError("");
  }

  if (authenticated) {
    const activeUsername = demoSession?.displayName ?? username.trim();
    const activeRole = demoSession?.role ?? role;
    const principalId = demoSession?.principalId ?? username.trim();
    const isDemoSession = demoSession !== null;
    const safeScreen = canAccessScreen(activeRole, authenticatedScreen)
      ? authenticatedScreen
      : "timetable";

    if (safeScreen === "analytics") {
      return (
        <AnalyticsBoundary
          onBack={() => setAuthenticatedScreen("timetable")}
          onLogout={handleLogout}
        >
          <AnalyticsDashboard
            username={activeUsername}
            principalId={principalId}
            role={activeRole}
            demoMode={isDemoSession}
            onNavigateTimetable={() => setAuthenticatedScreen("timetable")}
            onNavigateRooms={() => setAuthenticatedScreen("rooms")}
            onLogout={handleLogout}
          />
        </AnalyticsBoundary>
      );
    }

    if (safeScreen === "rooms") {
      return (
        <RoomDashboard
          username={activeUsername}
          principalId={principalId}
          role={activeRole}
          demoMode={isDemoSession}
          onNavigateTimetable={() => setAuthenticatedScreen("timetable")}
          onNavigateAnalytics={() => setAuthenticatedScreen("analytics")}
          onLogout={handleLogout}
        />
      );
    }

    return (
      <TimetableDashboard
        username={activeUsername}
        principalId={principalId}
        role={activeRole}
        demoMode={isDemoSession}
        onNavigateAnalytics={() => setAuthenticatedScreen("analytics")}
        onNavigateRooms={() => setAuthenticatedScreen("rooms")}
        onLogout={handleLogout}
      />
    );
  }

  return <LoginPage loading={loading} authenticationError={error} onLogin={handleLogin} />;
}
