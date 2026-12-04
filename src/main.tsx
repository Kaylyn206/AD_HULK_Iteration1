import React, { Component, type ErrorInfo, type ReactNode } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
import { ThemeProvider } from "./theme";
import { SessionProvider } from "./auth/SessionContext";

type AppErrorBoundaryState = {
  hasError: boolean;
};

class AppErrorBoundary extends Component<{ children: ReactNode }, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("The application could not render.", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="startup-fallback" role="alert">
          <section>
            <span className="mobile-brand">UTM • Faculty of Computing</span>
            <p className="overline">TIMETABLE ANALYTICS</p>
            <h1>We couldn’t load the live service.</h1>
            <p>
              The UTM TTMS service may be temporarily unavailable. You can reload the application
              and continue using the clearly labelled Demo Mode.
            </p>
            <button type="button" onClick={() => window.location.reload()}>
              Reload login
            </button>
            <small>Demo Mode uses sample data and is not real UTM authentication.</small>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Application root element was not found.");
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <ThemeProvider>
      <SessionProvider>
        <AppErrorBoundary>
          <App />
        </AppErrorBoundary>
      </SessionProvider>
    </ThemeProvider>
  </React.StrictMode>,
);
