import type { TimetableClass, Weekday } from "../types/timetable";
import { timeToMinutes, WEEKDAYS } from "./timetable";

export type DailyWorkload = {
  day: Weekday;
  label: string;
  classCount: number;
  minutes: number;
};

export type FreeTimeGap = {
  day: Weekday;
  startTime: string;
  endTime: string;
  minutes: number;
  before: TimetableClass;
  after: TimetableClass;
};

export function calculateDailyWorkload(classes: TimetableClass[]): DailyWorkload[] {
  return WEEKDAYS.map(({ id, label }) => {
    const dayClasses = classes.filter((item) => item.day === id);
    return {
      day: id,
      label,
      classCount: dayClasses.length,
      minutes: dayClasses.reduce(
        (total, item) =>
          total + Math.max(0, timeToMinutes(item.endTime) - timeToMinutes(item.startTime)),
        0,
      ),
    };
  });
}

export function findBusiestDays(workload: DailyWorkload[]) {
  const highestMinutes = Math.max(0, ...workload.map((item) => item.minutes));
  return {
    minutes: highestMinutes,
    days: workload.filter((item) => item.minutes === highestMinutes),
  };
}

export function calculateFreeTimeGaps(classes: TimetableClass[]): FreeTimeGap[] {
  const gaps: FreeTimeGap[] = [];

  WEEKDAYS.forEach(({ id: day }) => {
    const dayClasses = classes
      .filter((item) => item.day === day)
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

    for (let index = 0; index < dayClasses.length - 1; index += 1) {
      const current = dayClasses[index];
      const next = dayClasses[index + 1];
      const gapMinutes = timeToMinutes(next.startTime) - timeToMinutes(current.endTime);

      if (gapMinutes > 0) {
        gaps.push({
          day,
          startTime: current.endTime,
          endTime: next.startTime,
          minutes: gapMinutes,
          before: current,
          after: next,
        });
      }
    }
  });

  return gaps;
}

export function getFreeTimeSummary(gaps: FreeTimeGap[]) {
  const totalMinutes = gaps.reduce((total, gap) => total + gap.minutes, 0);
  const longestGap = gaps.reduce<FreeTimeGap | null>(
    (longest, gap) => (!longest || gap.minutes > longest.minutes ? gap : longest),
    null,
  );

  return {
    totalMinutes,
    averageMinutes: gaps.length ? Math.round(totalMinutes / gaps.length) : 0,
    longestGap,
  };
}

export function getCourseDistribution(classes: TimetableClass[]) {
  const counts = new Map<string, { name: string; count: number }>();
  classes.forEach((item) => {
    const existing = counts.get(item.courseCode);
    counts.set(item.courseCode, {
      name: `${item.courseCode} · ${item.courseName}`,
      count: (existing?.count ?? 0) + 1,
    });
  });
  return [...counts.values()].sort((a, b) => b.count - a.count);
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (!hours) return `${remainingMinutes}m`;
  if (!remainingMinutes) return `${hours}h`;
  return `${hours}h ${remainingMinutes}m`;
}
