import type { TimetableClass, TimetableClash, Weekday } from "../types/timetable";

export const WEEKDAYS: { id: Weekday; short: string; label: string }[] = [
  { id: "monday", short: "MON", label: "Monday" },
  { id: "tuesday", short: "TUE", label: "Tuesday" },
  { id: "wednesday", short: "WED", label: "Wednesday" },
  { id: "thursday", short: "THU", label: "Thursday" },
  { id: "friday", short: "FRI", label: "Friday" },
];

export function timeToMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

export function formatTime(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${String(minutes).padStart(2, "0")} ${period}`;
}

function sharesFacultyResource(first: TimetableClass, second: TimetableClass) {
  const sharedRoom = Boolean(first.room && second.room && first.room === second.room);
  const sharedLecturer = (first.lecturerIds ?? []).some((id) => second.lecturerIds?.includes(id));
  const sharedGroup = (first.studentGroups ?? []).some((group) =>
    second.studentGroups?.includes(group),
  );
  return sharedRoom || sharedLecturer || sharedGroup;
}

export function detectClashes(
  classes: TimetableClass[],
  scope: "personal" | "faculty" = "personal",
): TimetableClash[] {
  const clashes: TimetableClash[] = [];

  WEEKDAYS.forEach(({ id: day }) => {
    const dayClasses = classes
      .filter((item) => item.day === day)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    for (let firstIndex = 0; firstIndex < dayClasses.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < dayClasses.length; secondIndex += 1) {
        const first = dayClasses[firstIndex];
        const second = dayClasses[secondIndex];
        const firstStart = timeToMinutes(first.startTime);
        const firstEnd = timeToMinutes(first.endTime);
        const secondStart = timeToMinutes(second.startTime);
        const secondEnd = timeToMinutes(second.endTime);

        const overlaps = firstStart < secondEnd && secondStart < firstEnd;
        const affectsSameResource = scope === "personal" || sharesFacultyResource(first, second);

        if (overlaps && affectsSameResource) {
          clashes.push({
            id: `${first.id}-${second.id}`,
            day,
            first,
            second,
            overlapStart: firstStart > secondStart ? first.startTime : second.startTime,
            overlapEnd: firstEnd < secondEnd ? first.endTime : second.endTime,
          });
        }
      }
    }
  });

  return clashes;
}

export function getSummary(classes: TimetableClass[]) {
  const totalMinutes = classes.reduce(
    (sum, item) => sum + timeToMinutes(item.endTime) - timeToMinutes(item.startTime),
    0,
  );
  const activeDays = new Set(classes.map((item) => item.day)).size;

  return {
    courses: new Set(classes.map((item) => item.courseCode)).size,
    classes: classes.length,
    contactHours: totalMinutes / 60,
    freeDays: WEEKDAYS.length - activeDays,
  };
}
