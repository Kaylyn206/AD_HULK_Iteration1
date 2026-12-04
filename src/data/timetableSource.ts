import type { AppSession } from "../auth/session";
import type { SemesterOption, TimetableClass } from "../types/timetable";
import { DEMO_SEMESTERS, getDemoTimetable } from "./demoTimetable";

/**
 * Semesters offered in the selectors. Demo Mode uses its labelled sample list;
 * a live source (TTMS `sesisemester`) is not connected yet.
 */
export function getSemesters(): SemesterOption[] {
  return DEMO_SEMESTERS;
}

export const CURRENT_SEMESTER_ID = DEMO_SEMESTERS[0].id;

/**
 * The only entry point pages use to read timetable records. It returns just the
 * records the signed-in principal is authorised to see:
 * - student: classes the student is enrolled in
 * - lecturer: sessions the lecturer teaches
 * - admin: the whole faculty timetable
 *
 * Demo records exist only for the current demo semester. Other semesters return an
 * empty list rather than invented data.
 */
export function getTimetableForSession(session: AppSession, semesterId: string): TimetableClass[] {
  if (session.mode !== "demo") return [];
  if (semesterId !== CURRENT_SEMESTER_ID) return [];
  return getDemoTimetable(session.principal.role, session.principal.id);
}
