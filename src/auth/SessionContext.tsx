import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { AuthenticatedPrincipal } from "../types/timetable";
import { clearSession, loadSession, saveSession, type AppSession } from "./session";

type SessionContextValue = {
  session: AppSession | null;
  startSession: (session: AppSession) => void;
  endSession: () => void;
};

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AppSession | null>(() => loadSession());

  const startSession = useCallback((next: AppSession) => {
    saveSession(next);
    setSession(next);
  }, []);

  const endSession = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ session, startSession, endSession }),
    [endSession, session, startSession],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSessionContext() {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSessionContext must be used within SessionProvider.");
  return context;
}

/** For screens that are only rendered while signed in. */
export function useActiveSession(): {
  session: AppSession;
  principal: AuthenticatedPrincipal;
  isDemo: boolean;
  endSession: () => void;
} {
  const { session, endSession } = useSessionContext();
  if (!session) throw new Error("useActiveSession requires an authenticated session.");
  return { session, principal: session.principal, isDemo: session.mode === "demo", endSession };
}
