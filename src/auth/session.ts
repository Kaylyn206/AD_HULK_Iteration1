import { resolveDemoPrincipal } from "../data/demoTimetable";
import type { AuthenticatedPrincipal, UserRole } from "../types/timetable";

/**
 * An authenticated application session. Only Demo Mode can create one today:
 * live TTMS authentication stays disabled until a secure, approved method exists.
 */
export type AppSession = {
  id: string;
  mode: "demo";
  principal: AuthenticatedPrincipal;
  createdAt: number;
  remembered: boolean;
};

export type DemoLoginResult = { ok: true; session: AppSession } | { ok: false; error: string };

const ROLE_LABELS: Record<UserRole, string> = {
  student: "Student",
  lecturer: "Lecturer",
  admin: "Administrator",
};

export const SESSION_STORAGE_KEY = "utm-timetable-demo-session";
/** Remembered demo sessions expire after seven days. */
export const REMEMBERED_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function createSessionId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  // Some Android WebViews and older Samsung Internet versions do not expose
  // randomUUID. Demo sessions hold no secrets, so a non-cryptographic id is enough.
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createDemoSession(
  role: UserRole,
  identifier: string,
  options: { remembered?: boolean; now?: number } = {},
): DemoLoginResult {
  if (!identifier.trim()) {
    return { ok: false, error: `Enter a demo ${ROLE_LABELS[role]} ID.` };
  }

  const principal = resolveDemoPrincipal(role, identifier);
  if (!principal) {
    return {
      ok: false,
      error: `“${identifier.trim()}” is not a demo ${ROLE_LABELS[role]} account. Use one of the demo IDs listed below.`,
    };
  }

  return {
    ok: true,
    session: {
      id: createSessionId(),
      mode: "demo",
      principal,
      createdAt: options.now ?? Date.now(),
      remembered: options.remembered ?? false,
    },
  };
}

type StoredSession = {
  id: string;
  mode: "demo";
  role: UserRole;
  principalId: string;
  createdAt: number;
  remembered: boolean;
};

type SessionStores = { persistent?: Storage; tab?: Storage };

function browserStores(): SessionStores {
  if (typeof window === "undefined") return {};
  try {
    return { persistent: window.localStorage, tab: window.sessionStorage };
  } catch {
    // Storage can be unavailable (private browsing, blocked cookies).
    return {};
  }
}

/**
 * Stores only the role and demo account ID, never credentials. A remembered
 * session survives browser restarts; otherwise it lasts for the current tab.
 */
export function saveSession(session: AppSession, stores: SessionStores = browserStores()) {
  const stored: StoredSession = {
    id: session.id,
    mode: session.mode,
    role: session.principal.role,
    principalId: session.principal.id,
    createdAt: session.createdAt,
    remembered: session.remembered,
  };
  clearSession(stores);
  const target = session.remembered ? stores.persistent : stores.tab;
  try {
    target?.setItem(SESSION_STORAGE_KEY, JSON.stringify(stored));
  } catch {
    // Quota or privacy errors only mean the session will not survive a reload.
  }
}

export function clearSession(stores: SessionStores = browserStores()) {
  try {
    stores.persistent?.removeItem(SESSION_STORAGE_KEY);
    stores.tab?.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

function isRole(value: unknown): value is UserRole {
  return value === "student" || value === "lecturer" || value === "admin";
}

/**
 * Restores a saved demo session. The stored account is re-validated against the
 * predefined demo accounts, so edited or stale storage cannot grant another identity.
 */
export function loadSession(
  stores: SessionStores = browserStores(),
  now = Date.now(),
): AppSession | null {
  for (const store of [stores.tab, stores.persistent]) {
    let raw: string | null = null;
    try {
      raw = store?.getItem(SESSION_STORAGE_KEY) ?? null;
    } catch {
      raw = null;
    }
    if (!raw) continue;

    try {
      const stored = JSON.parse(raw) as Partial<StoredSession>;
      const principal =
        stored.mode === "demo" &&
        isRole(stored.role) &&
        typeof stored.principalId === "string" &&
        typeof stored.id === "string" &&
        typeof stored.createdAt === "number"
          ? resolveDemoPrincipal(stored.role, stored.principalId)
          : null;
      const expired =
        stored.remembered === true &&
        typeof stored.createdAt === "number" &&
        now - stored.createdAt > REMEMBERED_SESSION_TTL_MS;

      if (principal && !expired && principal.role === stored.role) {
        return {
          id: stored.id!,
          mode: "demo",
          principal,
          createdAt: stored.createdAt!,
          remembered: stored.remembered === true,
        };
      }
    } catch {
      // Fall through and discard malformed data.
    }
    try {
      store?.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // Ignore.
    }
  }
  return null;
}
