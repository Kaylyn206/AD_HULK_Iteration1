export type UserRole = "student" | "lecturer" | "admin";

export type Weekday = "monday" | "tuesday" | "wednesday" | "thursday" | "friday";

export type ClassType = "Lecture" | "Tutorial" | "Laboratory";

export type TimetableClass = {
  id: string;
  day: Weekday;
  courseCode: string;
  courseName: string;
  classType?: ClassType;
  startTime: string;
  endTime: string;
  room?: string;
  lecturer?: string;
  lecturerIds?: string[];
  lecturers?: Array<{ id: string; name: string }>;
  studentGroups?: string[];
  studentIds?: string[];
  color: "blue" | "teal" | "violet" | "amber";
};

export type AuthenticatedPrincipal = {
  id: string;
  displayName: string;
  role: UserRole;
};

/** Why two faculty sessions conflict. */
export type ClashReason = "room" | "lecturer" | "section" | "student";

export type TimetableClash = {
  id: string;
  day: Weekday;
  first: TimetableClass;
  second: TimetableClass;
  overlapStart: string;
  overlapEnd: string;
  /** Resources both sessions share. Empty for a personal overlap with no shared resource. */
  reasons: ClashReason[];
};

export type SemesterOption = {
  id: string;
  session: string;
  semester: number;
  label: string;
};
