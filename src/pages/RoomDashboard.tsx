import { useEffect, useMemo, useRef, useState } from "react";
import {
  BottomNavigation,
  EmptyState,
  SecondaryButton,
  ThemeToggle,
  type NavigationItem,
} from "../components/ui";
import AlertBell from "../components/AlertBell";
import { can, navigationForRole } from "../auth/rbac";
import { useActiveSession } from "../auth/SessionContext";
import GoogleChart from "../components/GoogleChart";
import { DEMO_ROOMS, DEMO_ROOM_BOOKINGS, ROOM_TIME_SLOTS } from "../data/demoRooms";
import { CURRENT_SEMESTER_ID, getSemesters, getTimetableForSession } from "../data/timetableSource";
import type { Room, RoomBooking, RoomScheduleStatus } from "../types/rooms";
import type { Weekday } from "../types/timetable";
import { formatDuration } from "../utils/analytics";
import { getOccupancySummary, getRoomStatus, getRoomUsage, getTimeSlotUsage } from "../utils/rooms";
import { formatTime, timeToMinutes, WEEKDAYS } from "../utils/timetable";
import { matchesSearch } from "../utils/search";
import { useTheme } from "../theme";

type RoomDashboardProps = {
  onNavigate: (screen: NavigationItem) => void;
  onLogout: () => void;
};

// Stable empty lists keep memoised calculations from re-running every render.
const NO_ROOMS: Room[] = [];
const NO_BOOKINGS: RoomBooking[] = [];

type RoomIcon =
  | "bell"
  | "calendar"
  | "chart"
  | "clock"
  | "filter"
  | "logout"
  | "pin"
  | "rooms"
  | "search"
  | "user"
  | "x";

function Icon({ name }: { name: RoomIcon }) {
  const paths: Record<RoomIcon, React.ReactNode> = {
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    chart: <path d="M4 20V10m6 10V4m6 16v-7m4 7H2" />,
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    filter: (
      <>
        <path d="M4 6h16M7 12h10M10 18h4" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    rooms: (
      <>
        <path d="M4 21V5a2 2 0 0 1 2-2h9v18M15 8h5v13M2 21h20" />
        <path d="M8 7h3M8 11h3M8 15h3" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5 21c.5-4.5 2.8-6.5 7-6.5s6.5 2 7 6.5" />
      </>
    ),
    x: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function statusCopy(status: RoomScheduleStatus) {
  if (status === "booked") return "Scheduled Booking";
  if (status === "no-booking") return "No Scheduled Booking";
  return "Schedule Unknown";
}

export default function RoomDashboard({ onNavigate, onLogout }: RoomDashboardProps) {
  const { session, principal, isDemo: demoMode } = useActiveSession();
  const role = principal.role;
  const canViewUtilisation = can(role, "rooms:utilisation");
  const semesters = getSemesters();
  const { theme } = useTheme();
  const [semesterId, setSemesterId] = useState(CURRENT_SEMESTER_ID);
  const [weekday, setWeekday] = useState<Weekday>("monday");
  const [timeSlotId, setTimeSlotId] = useState(ROOM_TIME_SLOTS[0].id);
  const [roomSearch, setRoomSearch] = useState("");
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [profileOpen, setProfileOpen] = useState(false);
  const [toast, setToast] = useState("");
  const assignedSessions = useMemo(
    // A lecturer checks rooms against their own teaching sessions only.
    () => (role === "lecturer" ? getTimetableForSession(session, CURRENT_SEMESTER_ID) : []),
    [role, session],
  );
  const [assignedSessionId, setAssignedSessionId] = useState(() => assignedSessions[0]?.id ?? "");
  const loadingTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    loadingTimer.current = window.setTimeout(() => setStatus("ready"), 550);
    return () => window.clearTimeout(loadingTimer.current);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const currentSemester = semesterId === CURRENT_SEMESTER_ID;
  const rooms = currentSemester && demoMode ? DEMO_ROOMS : NO_ROOMS;
  const bookings = currentSemester && demoMode ? DEMO_ROOM_BOOKINGS : NO_BOOKINGS;
  const selectedSemester = semesters.find((semester) => semester.id === semesterId) ?? semesters[0];
  // Lecturers without an assigned session pick the day and time slot manually.
  const showSlotPicker = canViewUtilisation || assignedSessions.length === 0;
  const selectedSlot = ROOM_TIME_SLOTS.find((slot) => slot.id === timeSlotId)!;
  const assignedSession = assignedSessions.find((session) => session.id === assignedSessionId);
  const activeDay = assignedSession?.day ?? weekday;
  const activeSlot = useMemo(
    () =>
      assignedSession
        ? {
            id: assignedSession.id,
            label: `${formatTime(assignedSession.startTime)} – ${formatTime(assignedSession.endTime)}`,
            startTime: assignedSession.startTime,
            endTime: assignedSession.endTime,
          }
        : selectedSlot,
    [assignedSession, selectedSlot],
  );
  const displayName = principal.displayName;
  const filteredRooms = useMemo(
    () =>
      rooms.filter((room) => {
        if (!roomSearch.trim()) return true;
        const roomStatus = statusCopy(getRoomStatus(room, bookings, activeDay, activeSlot));
        const availabilityTerms =
          roomStatus === "No Scheduled Booking"
            ? "availability available open no booking"
            : roomStatus === "Scheduled Booking"
              ? "unavailable occupied booked"
              : "availability unknown";
        const relatedBookings = bookings.filter((booking) => booking.roomId === room.id);
        const values = [
          room.id,
          room.name,
          room.shortName,
          room.building,
          room.type,
          roomStatus,
          availabilityTerms,
          ...relatedBookings.flatMap((booking) => [
            booking.courseCode,
            booking.courseName,
            booking.lecturer,
            ...(booking.lecturerIds ?? []),
            ...(booking.studentGroups ?? []),
            ...(booking.studentGroups ?? []).map((group) => `Group ${group}`),
            booking.day,
            booking.startTime,
            booking.endTime,
            formatTime(booking.startTime),
            formatTime(booking.endTime),
          ]),
        ];
        return matchesSearch(roomSearch, values);
      }),
    [activeDay, activeSlot, bookings, roomSearch, rooms],
  );
  const occupancy = useMemo(
    () => getOccupancySummary(filteredRooms, bookings, activeDay, activeSlot),
    [activeDay, activeSlot, bookings, filteredRooms],
  );
  const roomUsage = useMemo(
    () => getRoomUsage(filteredRooms, bookings, weekday),
    [bookings, filteredRooms, weekday],
  );
  const timeUsage = useMemo(
    () => getTimeSlotUsage(filteredRooms, bookings, weekday, ROOM_TIME_SLOTS),
    [bookings, filteredRooms, weekday],
  );
  const mostUsed = roomUsage.find((item) => item.sessions > 0);
  const usedRooms = roomUsage.filter((item) => item.sessions > 0);
  const leastUsed = usedRooms.length > 1 ? usedRooms[usedRooms.length - 1] : null;
  const heaviestSlot = timeUsage.reduce<(typeof timeUsage)[number] | null>(
    (highest, item) => (!highest || item.roomBookings > highest.roomBookings ? item : highest),
    null,
  );

  const roomUsageChart = useMemo(
    () => [
      ["Room", "Scheduled Sessions", { role: "style" }, { role: "tooltip" }],
      ...roomUsage.map((item, index) => [
        item.room.shortName,
        item.sessions,
        index === 0 && item.sessions > 0 ? "#103563" : "#76A7D6",
        `${item.room.name}: ${item.sessions} scheduled ${item.sessions === 1 ? "session" : "sessions"} (${formatDuration(item.minutes)})`,
      ]),
    ],
    [roomUsage],
  );

  const timeSlotChart = useMemo(
    () => [
      ["Time Slot", "Rooms with Bookings", { role: "style" }, { role: "tooltip" }],
      ...timeUsage.map((item) => [
        item.slot.id,
        item.roomBookings,
        item.slot.id === heaviestSlot?.slot.id && item.roomBookings > 0 ? "#103563" : "#4D83BB",
        `${item.slot.label}: ${item.roomBookings} rooms with scheduled bookings`,
      ]),
    ],
    [heaviestSlot?.slot.id, timeUsage],
  );

  const occupancyChart = useMemo(
    () => [
      ["Status", "Rooms"],
      ["Scheduled bookings", occupancy.bookedRooms],
      ["No scheduled booking", occupancy.noBookingRooms],
      ["Unknown schedule", occupancy.unknownRooms],
    ],
    [occupancy],
  );

  const chartText = theme === "dark" ? "#CBD7E5" : "#64788E";
  const chartGrid = theme === "dark" ? "#34465B" : "#E8EEF4";
  const columnOptions = useMemo(
    () => ({
      backgroundColor: "transparent",
      chartArea: { left: 35, top: 18, width: "84%", height: "67%" },
      fontName: "Inter",
      legend: { position: "none" },
      hAxis: { textStyle: { color: chartText, fontSize: 8 }, baselineColor: chartGrid },
      vAxis: {
        minValue: 0,
        format: "0",
        gridlines: { color: chartGrid, count: 4 },
        baselineColor: chartGrid,
        textStyle: { color: chartText, fontSize: 8 },
      },
      tooltip: { textStyle: { fontName: "Inter", fontSize: 10 } },
    }),
    [chartGrid, chartText],
  );

  const pieOptions = useMemo(
    () => ({
      backgroundColor: "transparent",
      chartArea: { left: 5, top: 8, width: "94%", height: "76%" },
      colors: ["#C85B63", "#49A276", "#9AA8B6"],
      fontName: "Inter",
      pieHole: 0.45,
      pieSliceText: "value",
      pieSliceTextStyle: { color: "#FFFFFF", fontSize: 9 },
      legend: {
        position: "bottom",
        textStyle: { color: chartText, fontSize: 8 },
        maxLines: 2,
      },
      tooltip: { text: "both", textStyle: { fontName: "Inter", fontSize: 10 } },
    }),
    [chartText],
  );

  function updateFilter(action: () => void) {
    action();
    setStatus("loading");
    window.clearTimeout(loadingTimer.current);
    loadingTimer.current = window.setTimeout(() => setStatus("ready"), 280);
  }

  function resetFilters() {
    updateFilter(() => {
      setSemesterId(CURRENT_SEMESTER_ID);
      setWeekday("monday");
      setTimeSlotId(ROOM_TIME_SLOTS[0].id);
      setRoomSearch("");
      setAssignedSessionId(assignedSessions[0]?.id ?? "");
    });
  }

  function roomBookings(room: Room) {
    return bookings
      .filter((booking) => booking.roomId === room.id && booking.day === activeDay)
      .sort((first, second) => timeToMinutes(first.startTime) - timeToMinutes(second.startTime));
  }

  function nextBooking(room: Room) {
    return roomBookings(room).find(
      (booking) => timeToMinutes(booking.startTime) >= timeToMinutes(activeSlot.endTime),
    );
  }

  return (
    <main className="app-shell dashboard-shell rooms-shell">
      <header className="dashboard-header rooms-header">
        <div className="dashboard-topbar">
          <div className="app-brand">
            <img src="/utm-logo.png" alt="UTM" />
            <span>
              <small>FACULTY OF COMPUTING</small>
              <strong>Timetable Analytics</strong>
            </span>
          </div>
          <div className="header-actions">
            <ThemeToggle />
            <AlertBell onActivate={(message) => setToast(message)} />
            <button
              type="button"
              className="avatar-button"
              aria-label="Open profile"
              aria-expanded={profileOpen}
              onClick={() => setProfileOpen((open) => !open)}
            >
              {displayName.slice(0, 1).toUpperCase()}
            </button>
          </div>
          {profileOpen && (
            <div className="profile-popover">
              <strong>{displayName}</strong>
              <span>{role} access</span>
              <button type="button" onClick={onLogout}>
                Sign out
              </button>
            </div>
          )}
        </div>
        <div className="page-intro rooms-intro">
          <div>
            <p>{canViewUtilisation ? "FACULTY SCHEDULING OVERVIEW" : "TEACHING ROOM CHECK"}</p>
            <h1>{canViewUtilisation ? "Room Utilisation" : "Classroom Availability"}</h1>
            <span>
              {canViewUtilisation
                ? "Monitor classroom occupancy and scheduled room usage across the Faculty of Computing."
                : "Check rooms against the exact day and time of one of your assigned classes."}
            </span>
          </div>
          {demoMode && <b>DEMO DATA</b>}
        </div>
        <span className="current-semester">
          <Icon name="calendar" />
          {selectedSemester.session} · Semester {selectedSemester.semester === 1 ? "I" : "II"}
        </span>
      </header>

      <div className="dashboard-content rooms-content">
        <aside className="room-limitation">
          <strong>
            {canViewUtilisation ? "Scheduled bookings only" : "Availability check only"}
          </strong>
          <span>
            “No Scheduled Booking” does not confirm that a room is physically empty.
            {role === "lecturer"
              ? " Room change submission requires an authorised backend workflow that TTMS does not currently expose."
              : " Faculty-wide records below are labelled demonstration data."}
          </span>
        </aside>

        <section className="room-filters" aria-labelledby="room-filters-heading">
          <div className="filter-title">
            <span>
              <Icon name="filter" />
            </span>
            <div>
              <h2 id="room-filters-heading">
                {canViewUtilisation ? "Room Filters" : "Assigned Class & Room Search"}
              </h2>
              <p>
                {canViewUtilisation
                  ? "Refine all room statistics and charts."
                  : "Choose your teaching session, then search relevant faculty rooms."}
              </p>
            </div>
            <button type="button" onClick={resetFilters}>
              Reset
            </button>
          </div>
          <div className="room-filter-grid">
            {role === "lecturer" && assignedSessions.length > 0 && (
              <label className="room-search-field">
                <span>Assigned Teaching Session</span>
                <select
                  value={assignedSessionId}
                  onChange={(event) => {
                    setAssignedSessionId(event.target.value);
                    setRoomSearch("");
                  }}
                >
                  {assignedSessions.map((session) => (
                    <option value={session.id} key={session.id}>
                      {session.courseCode} · Group {session.studentGroups?.join(", ")} ·{" "}
                      {WEEKDAYS.find((day) => day.id === session.day)?.label}{" "}
                      {formatTime(session.startTime)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              <span>Academic Semester</span>
              <select
                value={semesterId}
                onChange={(event) => updateFilter(() => setSemesterId(event.target.value))}
              >
                {semesters.map((semester) => (
                  <option value={semester.id} key={semester.id}>
                    {semester.label}
                  </option>
                ))}
              </select>
            </label>
            {showSlotPicker && (
              <label>
                <span>Weekday</span>
                <select
                  value={weekday}
                  onChange={(event) =>
                    updateFilter(() => setWeekday(event.target.value as Weekday))
                  }
                >
                  {WEEKDAYS.map((day) => (
                    <option value={day.id} key={day.id}>
                      {day.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {showSlotPicker && (
              <label>
                <span>Time Slot</span>
                <select
                  value={timeSlotId}
                  onChange={(event) => updateFilter(() => setTimeSlotId(event.target.value))}
                >
                  {ROOM_TIME_SLOTS.map((slot) => (
                    <option value={slot.id} key={slot.id}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="room-search-field">
              <span>Classroom, course, person, group, time or availability</span>
              <div>
                <Icon name="search" />
                <input
                  type="search"
                  value={roomSearch}
                  onChange={(event) => setRoomSearch(event.target.value)}
                  placeholder="Search room name or code"
                />
              </div>
            </label>
          </div>
        </section>

        {status === "loading" && (
          <div className="rooms-loading" aria-label="Loading room utilisation">
            <span />
            <span />
            <span />
          </div>
        )}

        {status === "error" && (
          <EmptyState
            title="Unable to load room data"
            description="The room scheduling service could not be reached. Check your connection and try again."
            icon={<Icon name="rooms" />}
            action={
              <SecondaryButton type="button" onClick={() => updateFilter(() => undefined)}>
                Try Again
              </SecondaryButton>
            }
          />
        )}

        {status === "ready" && !currentSemester && (
          <EmptyState
            title="No rooms found"
            description="No room schedule is provided for this semester. No bookings or room availability have been invented."
            icon={<Icon name="rooms" />}
            action={
              <SecondaryButton type="button" onClick={resetFilters}>
                Clear Filters
              </SecondaryButton>
            }
          />
        )}

        {status === "ready" && currentSemester && rooms.length === 0 && (
          <EmptyState
            title="No rooms found"
            description="No authorised room records are available for this session."
            icon={<Icon name="rooms" />}
            action={
              <SecondaryButton type="button" onClick={() => updateFilter(() => undefined)}>
                Try Again
              </SecondaryButton>
            }
          />
        )}

        {status === "ready" && currentSemester && rooms.length > 0 && (
          <>
            <section
              className="rooms-section available-section"
              aria-labelledby="available-heading"
            >
              <div className="section-heading">
                <div>
                  <h2 id="available-heading">Available Classrooms</h2>
                  <p>Scheduled status for the selected day and time.</p>
                </div>
                <span className="room-result-count">{filteredRooms.length} rooms</span>
              </div>

              {filteredRooms.length ? (
                <div className="room-card-list">
                  {filteredRooms
                    .map((room) => ({
                      room,
                      scheduleStatus: getRoomStatus(room, bookings, activeDay, activeSlot),
                    }))
                    .sort(
                      (first, second) =>
                        Number(second.scheduleStatus === "no-booking") -
                        Number(first.scheduleStatus === "no-booking"),
                    )
                    .map(({ room, scheduleStatus }) => {
                      const upcoming = nextBooking(room);
                      return (
                        <button
                          type="button"
                          className={`room-status-card status-${scheduleStatus}`}
                          key={room.id}
                          onClick={() => setSelectedRoom(room)}
                        >
                          <span className="room-status-dot" />
                          <span className="room-card-main">
                            <span>
                              <strong>{room.shortName}</strong>
                              <small>{room.name}</small>
                            </span>
                            <em>{statusCopy(scheduleStatus)}</em>
                          </span>
                          <span className="room-card-meta">
                            <span>
                              <Icon name="pin" />
                              {room.id} · {room.building}
                            </span>
                            <small>
                              {WEEKDAYS.find((day) => day.id === activeDay)?.label} ·{" "}
                              {activeSlot.label}
                            </small>
                            <small>
                              {scheduleStatus === "unknown"
                                ? "Next booking unavailable"
                                : upcoming
                                  ? `Next: ${formatTime(upcoming.startTime)} · ${upcoming.courseCode}`
                                  : "No later scheduled booking known"}
                            </small>
                          </span>
                          <i aria-hidden="true">›</i>
                        </button>
                      );
                    })}
                </div>
              ) : (
                <EmptyState
                  title="No rooms found"
                  description={`No classrooms match “${roomSearch}”. Try another name or room code.`}
                  icon={<Icon name="search" />}
                  action={
                    <SecondaryButton type="button" onClick={() => setRoomSearch("")}>
                      Reset Search
                    </SecondaryButton>
                  }
                />
              )}
            </section>

            {canViewUtilisation && (
              <>
                <section
                  className="rooms-section occupancy-section"
                  aria-labelledby="occupancy-heading"
                >
                  <div className="section-heading">
                    <div>
                      <h2 id="occupancy-heading">Room Occupancy</h2>
                      <p>Scheduled usage, not physical occupancy.</p>
                    </div>
                  </div>
                  <div className="occupancy-grid">
                    <article>
                      <small>Known rooms</small>
                      <strong>{occupancy.knownRooms}</strong>
                      <span>In denominator</span>
                    </article>
                    <article className="occupied">
                      <small>With bookings</small>
                      <strong>{occupancy.bookedRooms}</strong>
                      <span>Selected slot</span>
                    </article>
                    <article className="open">
                      <small>No booking</small>
                      <strong>{occupancy.noBookingRooms}</strong>
                      <span>Scheduled records</span>
                    </article>
                    <article>
                      <small>Occupancy</small>
                      <strong>
                        {occupancy.occupancyPercentage === null
                          ? "N/A"
                          : `${occupancy.occupancyPercentage}%`}
                      </strong>
                      <span>{occupancy.unknownRooms} unknown</span>
                    </article>
                  </div>
                </section>

                <section className="rooms-section usage-section" aria-labelledby="usage-heading">
                  <div className="section-heading">
                    <div>
                      <h2 id="usage-heading">Room Usage Statistics</h2>
                      <p>Calculated for the selected weekday.</p>
                    </div>
                  </div>
                  <div className="usage-highlights">
                    <article>
                      <span>Most scheduled</span>
                      <strong>{mostUsed?.room.shortName ?? "None"}</strong>
                      <small>
                        {mostUsed
                          ? `${mostUsed.sessions} sessions · ${formatDuration(mostUsed.minutes)}`
                          : "No scheduled sessions"}
                      </small>
                    </article>
                    <article>
                      <span>Least scheduled</span>
                      <strong>{leastUsed?.room.shortName ?? "Insufficient data"}</strong>
                      <small>
                        {leastUsed
                          ? `${leastUsed.sessions} sessions · ${formatDuration(leastUsed.minutes)}`
                          : "Requires two used rooms"}
                      </small>
                    </article>
                  </div>
                  <div className="room-usage-list">
                    {roomUsage.map((item) => (
                      <button
                        type="button"
                        key={item.room.id}
                        onClick={() => setSelectedRoom(item.room)}
                      >
                        <span>
                          <strong>{item.room.shortName}</strong>
                          <small>{item.room.name}</small>
                        </span>
                        <span>
                          <b>{item.sessions}</b> sessions
                          <small>{formatDuration(item.minutes)}</small>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="rooms-section time-utilisation" aria-labelledby="time-heading">
                  <div className="section-heading">
                    <div>
                      <h2 id="time-heading">Time-Slot Utilisation</h2>
                      <p>Scheduled room patterns across the day.</p>
                    </div>
                  </div>
                  <div className="heaviest-slot">
                    <Icon name="clock" />
                    <span>
                      <small>Most heavily scheduled</small>
                      <strong>{heaviestSlot?.slot.label ?? "No data"}</strong>
                    </span>
                    <b>{heaviestSlot?.roomBookings ?? 0} rooms</b>
                  </div>
                  <div className="slot-usage-list">
                    {timeUsage.map((item) => (
                      <button
                        type="button"
                        className={item.slot.id === timeSlotId ? "selected" : ""}
                        key={item.slot.id}
                        onClick={() => updateFilter(() => setTimeSlotId(item.slot.id))}
                      >
                        <span>
                          <strong>{item.slot.label}</strong>
                          <small>{formatDuration(item.usageMinutes)} scheduled usage</small>
                        </span>
                        <div>
                          <i
                            style={{
                              width: `${occupancy.knownRooms ? (item.roomBookings / occupancy.knownRooms) * 100 : 0}%`,
                            }}
                          />
                        </div>
                        <b>{item.roomBookings}</b>
                        <small>{item.noBookingRooms} no booking</small>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="rooms-section chart-card" aria-labelledby="room-chart-heading">
                  <div className="section-heading">
                    <div>
                      <h2 id="room-chart-heading">Room Usage Comparison</h2>
                      <p>Scheduled sessions by classroom.</p>
                    </div>
                  </div>
                  <GoogleChart
                    type="ColumnChart"
                    data={roomUsageChart}
                    options={columnOptions}
                    empty={!roomUsage.length}
                  />
                </section>

                <section className="rooms-section chart-card" aria-labelledby="slot-chart-heading">
                  <div className="section-heading">
                    <div>
                      <h2 id="slot-chart-heading">Time-Slot Utilisation</h2>
                      <p>Rooms with scheduled bookings by time slot.</p>
                    </div>
                  </div>
                  <GoogleChart
                    type="ColumnChart"
                    data={timeSlotChart}
                    options={columnOptions}
                    empty={!timeUsage.length}
                  />
                </section>

                <section
                  className="rooms-section chart-card"
                  aria-labelledby="distribution-heading"
                >
                  <div className="section-heading">
                    <div>
                      <h2 id="distribution-heading">Occupancy Distribution</h2>
                      <p>Known and unknown scheduling status.</p>
                    </div>
                  </div>
                  <GoogleChart
                    type="PieChart"
                    data={occupancyChart}
                    options={pieOptions}
                    empty={!filteredRooms.length}
                  />
                </section>
              </>
            )}
          </>
        )}
      </div>

      <BottomNavigation
        activeItem="rooms"
        allowedItems={navigationForRole(role)}
        onNavigate={(item) => {
          if (item !== "rooms") onNavigate(item);
        }}
        onLogout={onLogout}
      />

      {selectedRoom && (
        <div className="detail-backdrop" role="presentation" onClick={() => setSelectedRoom(null)}>
          <section
            className="class-detail room-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <span className="sheet-handle" />
            <button
              type="button"
              className="detail-close"
              aria-label="Close room details"
              onClick={() => setSelectedRoom(null)}
            >
              <Icon name="x" />
            </button>
            <div className="room-detail-heading">
              <span>
                <Icon name="rooms" />
              </span>
              <div>
                <small>{selectedRoom.type}</small>
                <h2 id="room-detail-title">{selectedRoom.shortName}</h2>
                <p>{selectedRoom.name}</p>
              </div>
            </div>
            <div className="room-detail-meta">
              <span>{selectedRoom.id}</span>
              <span>{selectedRoom.building}</span>
              <span>
                {selectedRoom.capacity ? `Capacity ${selectedRoom.capacity}` : "Capacity unknown"}
              </span>
            </div>
            <div className="room-detail-day">
              <strong>{WEEKDAYS.find((day) => day.id === activeDay)?.label} Schedule</strong>
              <small>Chronological scheduled bookings</small>
            </div>
            {selectedRoom.scheduleKnown ? (
              roomBookings(selectedRoom).length ? (
                <div className="room-detail-sessions">
                  {roomBookings(selectedRoom).map((booking) => (
                    <article key={booking.id}>
                      <time>
                        {formatTime(booking.startTime)}
                        <small>{formatTime(booking.endTime)}</small>
                      </time>
                      <div>
                        <strong>{booking.courseCode}</strong>
                        <span>{booking.courseName}</span>
                        {booking.lecturer && <small>{booking.lecturer}</small>}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="analytics-inline-empty">
                  No scheduled bookings are recorded for this room on the selected weekday.
                </div>
              )
            ) : (
              <div className="analytics-inline-empty">
                Room schedule information is unavailable for this demonstration record.
              </div>
            )}
            <p className="detail-demo-note">
              Demo schedule only · “No Scheduled Booking” is not confirmed physical availability.
              {role === "lecturer"
                ? " Room changes cannot be submitted until an authorised backend workflow is connected."
                : ""}
            </p>
          </section>
        </div>
      )}

      {toast && (
        <div className="app-toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}
