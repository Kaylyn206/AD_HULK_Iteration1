import { useMemo } from "react";
import { dataScopeForRole } from "../auth/rbac";
import { useActiveSession } from "../auth/SessionContext";
import { CURRENT_SEMESTER_ID, getTimetableForSession } from "../data/timetableSource";
import { detectClashes } from "../utils/timetable";

/**
 * Header bell backed by real data: the only alerts the app can produce today are
 * timetable clashes in the signed-in user's current-semester timetable. The dot is
 * shown only when at least one clash exists.
 */
export default function AlertBell({
  onActivate,
}: {
  onActivate: (message: string, clashCount: number) => void;
}) {
  const { session } = useActiveSession();
  const clashCount = useMemo(() => {
    const records = getTimetableForSession(session, CURRENT_SEMESTER_ID);
    return detectClashes(records, dataScopeForRole(session.principal.role)).length;
  }, [session]);

  const label =
    clashCount === 0
      ? "Timetable alerts: none"
      : `Timetable alerts: ${clashCount} ${clashCount === 1 ? "clash" : "clashes"}`;

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() =>
        onActivate(
          clashCount === 0
            ? "No timetable clashes detected this semester."
            : `${clashCount} timetable ${clashCount === 1 ? "clash" : "clashes"} detected. See Timetable Alerts.`,
          clashCount,
        )
      }
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </svg>
      {clashCount > 0 && <i />}
    </button>
  );
}
