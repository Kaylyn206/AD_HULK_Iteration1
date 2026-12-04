import type {
  AuthenticatedPrincipal,
  SemesterOption,
  TimetableClass,
  UserRole,
} from "../types/timetable";

export const DEMO_SEMESTERS: SemesterOption[] = [
  {
    id: "202620271",
    session: "2026/2027",
    semester: 1,
    label: "2026/2027 · Semester I",
  },
  {
    id: "202520262",
    session: "2025/2026",
    semester: 2,
    label: "2025/2026 · Semester II",
  },
];

export const DEMO_PRINCIPALS: Record<UserRole, AuthenticatedPrincipal[]> = {
  student: [
    { id: "A23CS0123", displayName: "Aina Rahman", role: "student" },
    { id: "A23CS0456", displayName: "Daniel Lee", role: "student" },
  ],
  lecturer: [
    { id: "L001", displayName: "Dr. Nur Aisyah", role: "lecturer" },
    { id: "L002", displayName: "Dr. Amir Hakim", role: "lecturer" },
    { id: "L003", displayName: "Ts. Siti Hajar", role: "lecturer" },
  ],
  admin: [{ id: "ADM001", displayName: "Faculty Administrator", role: "admin" }],
};

const nur = { id: "L001", name: "Dr. Nur Aisyah" };
const amir = { id: "L002", name: "Dr. Amir Hakim" };
const siti = { id: "L003", name: "Ts. Siti Hajar" };
const lee = { id: "L004", name: "Dr. Lee Wei Jian" };
const farah = { id: "L005", name: "Dr. Farah Nadia" };

// Normalised faculty sessions: courses may have multiple sessions, groups,
// rooms, and lecturers. Audience arrays are used for Demo Mode access checks.
export const DEMO_FACULTY_TIMETABLE: TimetableClass[] = [
  {
    id: "demo-secr2043-01-lec",
    day: "monday",
    courseCode: "SECR2043",
    courseName: "Operating Systems",
    classType: "Lecture",
    startTime: "09:00",
    endTime: "11:00",
    room: "N28A-03-05",
    lecturer: nur.name,
    lecturerIds: [nur.id],
    lecturers: [nur],
    studentGroups: ["01"],
    studentIds: ["A23CS0123"],
    color: "blue",
  },
  {
    id: "demo-secr2043-02-tut",
    day: "thursday",
    courseCode: "SECR2043",
    courseName: "Operating Systems",
    classType: "Tutorial",
    startTime: "14:00",
    endTime: "16:00",
    room: "N28-106-01",
    lecturer: `${nur.name}, ${amir.name}`,
    lecturerIds: [nur.id, amir.id],
    lecturers: [nur, amir],
    studentGroups: ["02"],
    studentIds: ["A23CS0456"],
    color: "blue",
  },
  {
    id: "demo-sejc2203-01",
    day: "monday",
    courseCode: "SEJC2203",
    courseName: "Software Engineering",
    classType: "Tutorial",
    startTime: "14:00",
    endTime: "16:00",
    room: "N28A-02-03",
    lecturer: amir.name,
    lecturerIds: [amir.id],
    lecturers: [amir],
    studentGroups: ["01"],
    studentIds: ["A23CS0123"],
    color: "violet",
  },
  {
    id: "demo-sejc2203-02",
    day: "friday",
    courseCode: "SEJC2203",
    courseName: "Software Engineering",
    classType: "Lecture",
    startTime: "10:00",
    endTime: "12:00",
    room: "N28-105-01",
    lecturer: amir.name,
    lecturerIds: [amir.id],
    lecturers: [amir],
    studentGroups: ["02"],
    studentIds: ["A23CS0456"],
    color: "violet",
  },
  {
    id: "demo-secd2523-01-lec",
    day: "tuesday",
    courseCode: "SECD2523",
    courseName: "Database",
    classType: "Lecture",
    startTime: "10:00",
    endTime: "12:00",
    room: "N28-105-01",
    lecturer: siti.name,
    lecturerIds: [siti.id],
    lecturers: [siti],
    studentGroups: ["01", "02"],
    studentIds: ["A23CS0123", "A23CS0456"],
    color: "teal",
  },
  {
    id: "demo-secd2523-01-lab",
    day: "tuesday",
    courseCode: "SECD2523",
    courseName: "Database",
    classType: "Laboratory",
    startTime: "14:00",
    endTime: "16:00",
    room: "N28A-04-02",
    lecturer: siti.name,
    lecturerIds: [siti.id],
    lecturers: [siti],
    studentGroups: ["01"],
    studentIds: ["A23CS0123"],
    color: "teal",
  },
  {
    id: "demo-secr2242-02",
    day: "wednesday",
    courseCode: "SECR2242",
    courseName: "Computer Networks",
    classType: "Lecture",
    startTime: "09:00",
    endTime: "11:00",
    room: "N28-106-02",
    lecturer: lee.name,
    lecturerIds: [lee.id],
    lecturers: [lee],
    studentGroups: ["02"],
    studentIds: ["A23CS0456"],
    color: "amber",
  },
  {
    id: "demo-secv3104-01",
    day: "wednesday",
    courseCode: "SECV3104",
    courseName: "Application Development",
    classType: "Laboratory",
    startTime: "13:00",
    endTime: "16:00",
    room: "N28-321-02",
    lecturer: farah.name,
    lecturerIds: [farah.id],
    lecturers: [farah],
    studentGroups: ["01"],
    studentIds: ["A23CS0123"],
    color: "blue",
  },
];

// Kept for room-booking derivation and explicit administrator faculty access.
export const DEMO_TIMETABLE = DEMO_FACULTY_TIMETABLE;

function compact(value: string) {
  return value.trim().replace(/\s+/g, "").toLowerCase();
}

/**
 * Returns the predefined demo account whose ID exactly matches the identifier
 * (case and whitespace ignored) for the selected role, or null. Unknown IDs and
 * IDs that belong to another role never resolve to a different person.
 */
export function resolveDemoPrincipal(
  role: UserRole,
  identifier: string,
): AuthenticatedPrincipal | null {
  const requested = compact(identifier);
  if (!requested) return null;
  return DEMO_PRINCIPALS[role].find((principal) => compact(principal.id) === requested) ?? null;
}

export function getDemoTimetable(role: UserRole, principalId: string) {
  if (role === "admin") return DEMO_FACULTY_TIMETABLE;
  if (role === "lecturer") {
    return DEMO_FACULTY_TIMETABLE.filter((item) => item.lecturerIds?.includes(principalId));
  }
  return DEMO_FACULTY_TIMETABLE.filter((item) => item.studentIds?.includes(principalId));
}
