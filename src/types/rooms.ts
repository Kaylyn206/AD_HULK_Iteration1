import type { Weekday } from "./timetable";

export type Room = {
  id: string;
  name: string;
  shortName: string;
  building: string;
  type: "Lecture Room" | "Laboratory";
  capacity?: number;
  scheduleKnown: boolean;
};

export type RoomBooking = {
  id: string;
  roomId: string;
  day: Weekday;
  startTime: string;
  endTime: string;
  courseCode: string;
  courseName: string;
  lecturer?: string;
  lecturerIds?: string[];
  studentGroups?: string[];
};

export type TimeSlot = {
  id: string;
  label: string;
  startTime: string;
  endTime: string;
};

export type RoomScheduleStatus = "booked" | "no-booking" | "unknown";
