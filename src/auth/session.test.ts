import { describe, expect, it } from "vitest";
import { resolveDemoPrincipal } from "../data/demoTimetable";
import {
  clearSession,
  createDemoSession,
  loadSession,
  REMEMBERED_SESSION_TTL_MS,
  saveSession,
  SESSION_STORAGE_KEY,
} from "./session";

class MemoryStorage implements Storage {
  private values = new Map<string, string>();
  get length() {
    return this.values.size;
  }
  clear() {
    this.values.clear();
  }
  getItem(key: string) {
    return this.values.get(key) ?? null;
  }
  key(index: number) {
    return [...this.values.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.values.delete(key);
  }
  setItem(key: string, value: string) {
    this.values.set(key, value);
  }
}

function stores() {
  return { persistent: new MemoryStorage(), tab: new MemoryStorage() };
}

describe("resolveDemoPrincipal", () => {
  it("resolves exact demo IDs, ignoring case and spaces", () => {
    expect(resolveDemoPrincipal("student", " a23cs0123 ")?.displayName).toBe("Aina Rahman");
    expect(resolveDemoPrincipal("lecturer", "L002")?.displayName).toBe("Dr. Amir Hakim");
    expect(resolveDemoPrincipal("admin", "adm001")?.role).toBe("admin");
  });

  it("never maps unknown or empty IDs to another person", () => {
    expect(resolveDemoPrincipal("student", "X999")).toBeNull();
    expect(resolveDemoPrincipal("student", "A23CS012")).toBeNull();
    expect(resolveDemoPrincipal("student", "")).toBeNull();
  });

  it("rejects an ID that belongs to a different role", () => {
    expect(resolveDemoPrincipal("student", "L001")).toBeNull();
    expect(resolveDemoPrincipal("lecturer", "ADM001")).toBeNull();
    expect(resolveDemoPrincipal("admin", "A23CS0123")).toBeNull();
  });
});

describe("createDemoSession", () => {
  it("creates a demo session for a valid account", () => {
    const result = createDemoSession("lecturer", "l001", { remembered: true, now: 1000 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.session.mode).toBe("demo");
    expect(result.session.principal).toEqual({
      id: "L001",
      displayName: "Dr. Nur Aisyah",
      role: "lecturer",
    });
    expect(result.session.createdAt).toBe(1000);
    expect(result.session.remembered).toBe(true);
  });

  it("explains why an unknown or empty ID is rejected", () => {
    expect(createDemoSession("student", "nobody")).toEqual({
      ok: false,
      error: "“nobody” is not a demo Student account. Use one of the demo IDs listed below.",
    });
    expect(createDemoSession("admin", "  ")).toEqual({
      ok: false,
      error: "Enter a demo Administrator ID.",
    });
  });
});

describe("session persistence", () => {
  function session(remembered: boolean, now = 1_000) {
    const result = createDemoSession("student", "A23CS0456", { remembered, now });
    if (!result.ok) throw new Error(result.error);
    return result.session;
  }

  it("keeps a normal session in tab storage only", () => {
    const storage = stores();
    saveSession(session(false), storage);
    expect(storage.tab.getItem(SESSION_STORAGE_KEY)).not.toBeNull();
    expect(storage.persistent.getItem(SESSION_STORAGE_KEY)).toBeNull();
    expect(loadSession(storage)?.principal.displayName).toBe("Daniel Lee");
  });

  it("keeps a remembered session in persistent storage and stores no password", () => {
    const storage = stores();
    saveSession(session(true), storage);
    const raw = storage.persistent.getItem(SESSION_STORAGE_KEY)!;
    expect(raw).not.toMatch(/password/i);
    expect(JSON.parse(raw)).toMatchObject({ role: "student", principalId: "A23CS0456" });
    expect(loadSession(storage, 2_000)?.remembered).toBe(true);
  });

  it("expires remembered sessions after seven days", () => {
    const storage = stores();
    saveSession(session(true, 0), storage);
    expect(loadSession(storage, REMEMBERED_SESSION_TTL_MS + 1)).toBeNull();
    expect(storage.persistent.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it("rejects stored data edited to an unknown or mismatched identity", () => {
    const storage = stores();
    saveSession(session(false), storage);
    const stored = JSON.parse(storage.tab.getItem(SESSION_STORAGE_KEY)!);

    storage.tab.setItem(SESSION_STORAGE_KEY, JSON.stringify({ ...stored, principalId: "X999" }));
    expect(loadSession(storage)).toBeNull();

    storage.tab.setItem(SESSION_STORAGE_KEY, JSON.stringify({ ...stored, role: "admin" }));
    expect(loadSession(storage)).toBeNull();

    storage.tab.setItem(SESSION_STORAGE_KEY, "{not json");
    expect(loadSession(storage)).toBeNull();
    expect(storage.tab.getItem(SESSION_STORAGE_KEY)).toBeNull();
  });

  it("clears both stores on logout", () => {
    const storage = stores();
    saveSession(session(true), storage);
    clearSession(storage);
    expect(loadSession(storage)).toBeNull();
  });
});
