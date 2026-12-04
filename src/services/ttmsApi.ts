type TtmsSession = {
  sesi_semester_id: string;
  sesi: string;
  semester: number;
  tarikh_mula: string;
  tarikh_tamat: string;
};

type TtmsScheduleRoom = {
  ruang?: {
    kod_ruang?: string;
    nama_ruang?: string;
    nama_ruang_singkatan?: string;
  };
};

export type TtmsRoom = {
  kod_ruang: string;
  nama_ruang: string;
  nama_ruang_singkatan: string;
  kod_fakulti: string;
  kod_jabatan: string;
  jenis: string;
  kapasiti: number;
};

export type TtmsRoomScheduleSlot = {
  id_jws: string | null;
  hari: number;
  masa: number;
  tarikh_mula: string;
  tarikh_tamat: string;
  catatan: string | null;
  kod_perkara: string | null;
  subjek: {
    kod_subjek: string;
    seksyen: string;
  } | null;
};

const TTMS_ENDPOINT = "http://web.fc.utm.my/ttms/web_man_webservice_json.cgi";

async function requestTtms<T>(parameters: Record<string, string>, signal?: AbortSignal) {
  const url = new URL(TTMS_ENDPOINT);
  Object.entries(parameters).forEach(([key, value]) => url.searchParams.set(key, value));

  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  } catch {
    throw new Error(
      "The TTMS service could not be reached. An HTTPS application may require a secure backend proxy.",
    );
  }

  if (!response.ok) {
    throw new Error(`TTMS returned HTTP ${response.status}.`);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new Error("TTMS returned an unreadable response.");
  }
}

export function fetchAcademicSessions(signal?: AbortSignal) {
  return requestTtms<TtmsSession[]>({ entity: "sesisemester" }, signal);
}

// Uses only parameters documented by the TTMS service. Personal schedule
// orchestration should call this after a secure session identifies subjects.
export function fetchSubjectSchedule(
  session: string,
  semester: number,
  courseCode: string,
  section: string,
  signal?: AbortSignal,
) {
  return requestTtms<TtmsScheduleRoom[]>(
    {
      entity: "jadual_subjek",
      sesi: session,
      semester: String(semester),
      kod_subjek: courseCode,
      seksyen: section,
    },
    signal,
  );
}

export function fetchFacultyRooms(roomCodeSearch = "", signal?: AbortSignal) {
  return requestTtms<Array<TtmsRoom | null>>(
    {
      entity: "ruang",
      kod_fakulti: "FSKSM",
      kod_ruang_like: roomCodeSearch,
    },
    signal,
  );
}

export function fetchRoomSchedule(
  session: string,
  semester: number,
  roomCode: string,
  signal?: AbortSignal,
) {
  return requestTtms<TtmsRoomScheduleSlot[]>(
    {
      entity: "jadual_ruang",
      sesi: session,
      semester: String(semester),
      kod_ruang: roomCode,
    },
    signal,
  );
}
