import { describe, expect, it } from "vitest";
import { createDemoSession } from "./session";
import { can, canAccessScreen, dataScopeForRole, navigationForRole } from "./rbac";
import { CURRENT_SEMESTER_ID, getTimetableForSession } from "../data/timetableSource";
import type { UserRole } from "../types/timetable";

describe("role permissions", () => {
  it("gives each role its own navigation", () => {
    expect(navigationForRole("student")).toEqual(["timetable", "analytics"]);
    expect(navigationForRole("lecturer")).toEqual(["timetable", "analytics", "rooms"]);
    expect(navigationForRole("admin")).toEqual(["timetable", "analytics", "rooms"]);
  });

  it("blocks students from the rooms screen", () => {
    expect(canAccessScreen("student", "rooms")).toBe(false);
  });

  it("limits room utilisation statistics to administrators", () => {
    expect(can("admin", "rooms:utilisation")).toBe(true);
    expect(can("lecturer", "rooms:utilisation")).toBe(false);
    expect(can("student", "rooms:utilisation")).toBe(false);
  });

  it("maps roles to data scopes", () => {
    expect(dataScopeForRole("student")).toBe("personal");
    expect(dataScopeForRole("lecturer")).toBe("teaching");
    expect(dataScopeForRole("admin")).toBe("faculty");
  });
});

describe("timetable data per user", () => {
  function recordsFor(role: UserRole, id: string, semesterId = CURRENT_SEMESTER_ID) {
    const result = createDemoSession(role, id);
    if (!result.ok) throw new Error(result.error);
    return getTimetableForSession(result.session, semesterId);
  }

  it("gives students only the classes they are enrolled in", () => {
    const records = recordsFor("student", "A23CS0123");
    expect(records.length).toBeGreaterThan(0);
    expect(records.every((item) => item.studentIds?.includes("A23CS0123"))).toBe(true);
  });

  it("gives the two demo students different timetables", () => {
    const first = recordsFor("student", "A23CS0123").map((item) => item.id);
    const second = recordsFor("student", "A23CS0456").map((item) => item.id);
    expect(first).not.toEqual(second);
  });

  it("gives lecturers only the sessions they teach, including co-taught ones", () => {
    const records = recordsFor("lecturer", "L002");
    expect(records.length).toBeGreaterThan(0);
    expect(records.every((item) => item.lecturerIds?.includes("L002"))).toBe(true);
  });

  it("gives administrators the whole faculty timetable", () => {
    const admin = recordsFor("admin", "ADM001");
    const students = new Set([
      ...recordsFor("student", "A23CS0123").map((item) => item.id),
      ...recordsFor("student", "A23CS0456").map((item) => item.id),
    ]);
    expect(admin.length).toBeGreaterThanOrEqual(students.size);
  });

  it("returns no invented records for other semesters", () => {
    expect(recordsFor("admin", "ADM001", "202520262")).toEqual([]);
  });
});
