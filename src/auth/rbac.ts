import type { UserRole } from "../types/timetable";
import type { NavigationItem } from "../components/ui";

export type Permission =
  | "personal:timetable"
  | "personal:analytics"
  | "teaching:timetable"
  | "teaching:analytics"
  | "rooms:availability"
  | "faculty:timetable"
  | "faculty:analytics"
  | "rooms:utilisation"
  | "rooms:manage"
  | "room-change:request";

const ROLE_PERMISSIONS: Record<UserRole, ReadonlySet<Permission>> = {
  student: new Set(["personal:timetable", "personal:analytics"]),
  lecturer: new Set([
    "teaching:timetable",
    "teaching:analytics",
    "rooms:availability",
    "room-change:request",
  ]),
  admin: new Set([
    "faculty:timetable",
    "faculty:analytics",
    "rooms:availability",
    "rooms:utilisation",
    "rooms:manage",
  ]),
};

export function can(role: UserRole, permission: Permission) {
  return ROLE_PERMISSIONS[role].has(permission);
}

export function navigationForRole(role: UserRole): NavigationItem[] {
  return role === "student" ? ["timetable", "analytics"] : ["timetable", "analytics", "rooms"];
}

export function canAccessScreen(role: UserRole, screen: "timetable" | "analytics" | "rooms") {
  if (screen === "rooms") return can(role, "rooms:availability");
  return true;
}
