import type { TimetableClass, UserRole } from "../types/timetable";
import { formatTime, WEEKDAYS } from "./timetable";

export function normalizeSearch(value: string) {
  return value.trim().replace(/\s+/g, "").toLocaleLowerCase();
}

function includesQuery(query: string, values: Array<string | undefined>) {
  return values.some((value) => normalizeSearch(value ?? "").includes(query));
}

export function searchTimetable(records: TimetableClass[], rawQuery: string, role: UserRole) {
  const query = normalizeSearch(rawQuery);
  if (!query) return records;

  return records.filter((record) => {
    const day = WEEKDAYS.find((item) => item.id === record.day)?.label;
    const common = [record.courseCode, record.courseName, record.room, day];
    if (role === "student") return includesQuery(query, [...common, record.lecturer]);
    if (role === "lecturer") {
      return includesQuery(query, [
        ...common,
        ...(record.studentGroups ?? []),
        ...(record.studentGroups ?? []).map((group) => `Group ${group}`),
        record.startTime,
        record.endTime,
        formatTime(record.startTime),
        formatTime(record.endTime),
      ]);
    }
    return includesQuery(query, [
      ...common,
      record.lecturer,
      ...(record.lecturerIds ?? []),
      ...(record.studentGroups ?? []),
      ...(record.studentGroups ?? []).map((group) => `Group ${group}`),
      record.startTime,
      record.endTime,
      formatTime(record.startTime),
      formatTime(record.endTime),
    ]);
  });
}
