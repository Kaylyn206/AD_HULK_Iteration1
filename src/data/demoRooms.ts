import type { Room, RoomBooking, TimeSlot } from "../types/rooms";
import { DEMO_FACULTY_TIMETABLE } from "./demoTimetable";

// Faculty-wide demonstration records only. They are not returned by a live TTMS session.
export const DEMO_ROOMS: Room[] = [
  {
    id: "N28-105-01",
    name: "Bilik Kuliah 1",
    shortName: "BK1",
    building: "Block N28",
    type: "Lecture Room",
    capacity: 168,
    scheduleKnown: true,
  },
  {
    id: "N28-106-01",
    name: "Bilik Kuliah 5",
    shortName: "BK5",
    building: "Block N28",
    type: "Lecture Room",
    capacity: 120,
    scheduleKnown: true,
  },
  {
    id: "N28-321-02",
    name: "CASE Laboratory",
    shortName: "MCASE",
    building: "Block N28",
    type: "Laboratory",
    capacity: 27,
    scheduleKnown: true,
  },
  {
    id: "N28-350-01",
    name: "Data Analytics Laboratory",
    shortName: "DAL",
    building: "Block N28",
    type: "Laboratory",
    capacity: 25,
    scheduleKnown: true,
  },
  {
    id: "N28-351-01",
    name: "Active Learning Laboratory",
    shortName: "ALL",
    building: "Block N28",
    type: "Laboratory",
    capacity: 36,
    scheduleKnown: true,
  },
  {
    id: "N28-352-02",
    name: "CCNA Teaching Laboratory",
    shortName: "CCNA",
    building: "Block N28",
    type: "Laboratory",
    capacity: 30,
    scheduleKnown: true,
  },
  {
    id: "N28-201-05",
    name: "UX Laboratory",
    shortName: "UXLAB",
    building: "Block N28",
    type: "Laboratory",
    scheduleKnown: false,
  },
  {
    id: "N28A-03-05",
    name: "Smart Classroom 3-05",
    shortName: "SC305",
    building: "Block N28A",
    type: "Lecture Room",
    capacity: 60,
    scheduleKnown: true,
  },
  {
    id: "N28A-02-03",
    name: "Tutorial Room 2-03",
    shortName: "TR203",
    building: "Block N28A",
    type: "Lecture Room",
    capacity: 40,
    scheduleKnown: true,
  },
  {
    id: "N28A-04-02",
    name: "Database Laboratory",
    shortName: "DBLAB",
    building: "Block N28A",
    type: "Laboratory",
    capacity: 35,
    scheduleKnown: true,
  },
];

export const DEMO_ROOM_BOOKINGS: RoomBooking[] = DEMO_FACULTY_TIMETABLE.filter(
  (session) => session.room,
).map((session) => ({
  id: `booking-${session.id}`,
  roomId: session.room!,
  day: session.day,
  startTime: session.startTime,
  endTime: session.endTime,
  courseCode: session.courseCode,
  courseName: session.courseName,
  lecturer: session.lecturer,
  lecturerIds: session.lecturerIds,
  studentGroups: session.studentGroups,
}));

export const ROOM_TIME_SLOTS: TimeSlot[] = [
  { id: "08-10", label: "8:00 AM – 10:00 AM", startTime: "08:00", endTime: "10:00" },
  { id: "10-12", label: "10:00 AM – 12:00 PM", startTime: "10:00", endTime: "12:00" },
  { id: "12-14", label: "12:00 PM – 2:00 PM", startTime: "12:00", endTime: "14:00" },
  { id: "14-16", label: "2:00 PM – 4:00 PM", startTime: "14:00", endTime: "16:00" },
  { id: "16-18", label: "4:00 PM – 6:00 PM", startTime: "16:00", endTime: "18:00" },
];
