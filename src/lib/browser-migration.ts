import type { Student } from "./tutor-data";

export type LegacyProfilePatch = {
  fullName?: string;
  subject?: string;
  city?: string;
  bio?: string;
  phone?: string;
  nickname?: string;
};

export type LegacyBrowserData = {
  sourceLabel: string;
  students: Student[];
  calendarNotes: Record<string, string>;
  profile: LegacyProfilePatch | null;
};

export type StorageReader = {
  getItem: (key: string) => string | null;
};

const STUDENTS_KEY = "tutorflow.students.v2";
const CALENDAR_KEY = "tutorflow.calendar";
const MOCK_ACCOUNTS_KEY = "digital-tutor.mock-accounts";
const MOCK_DB_KEY = "digital-tutor.mock-db";

function parseJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function normalizeNotes(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "string" && v.trim()) out[k] = v;
  }
  return out;
}

function normalizeStudents(raw: unknown): Student[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is Student =>
    Boolean(item && typeof item === "object" && typeof (item as Student).id === "string"),
  );
}

export function shouldPushLocalOverRemote(localStudents: Student[], remoteValue: unknown): boolean {
  if (localStudents.length === 0) return false;
  if (!Array.isArray(remoteValue)) return true;
  return remoteValue.length === 0;
}

export function mergeStudentLists(primary: Student[], secondary: Student[]): Student[] {
  const seen = new Set(primary.map((s) => s.id));
  const merged = [...primary];
  for (const item of secondary) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      merged.push(item);
    }
  }
  return merged;
}

export function mergeCalendarNotes(
  primary: Record<string, string>,
  secondary: Record<string, string>,
): Record<string, string> {
  return { ...secondary, ...primary };
}

/**
 * Extracts unsynced legacy browser data belonging to the exact signed-in email
 * (e.g. from local mock fallback storage before cloud sync was active).
 */
export function findLegacyBrowserData(
  storage: StorageReader,
  email: string | null | undefined,
  currentUserId: string | null | undefined,
): LegacyBrowserData | null {
  const cleanEmail = (email ?? "").trim().toLowerCase();
  if (!cleanEmail) return null;

  const mockAccounts =
    parseJson<Record<string, { id?: string; email?: string }>>(
      storage.getItem(MOCK_ACCOUNTS_KEY),
    ) ?? {};
  const mockMatch =
    mockAccounts[cleanEmail] ??
    Object.values(mockAccounts).find((acc) => acc?.email?.trim().toLowerCase() === cleanEmail);
  const legacyId = mockMatch?.id;
  if (!legacyId || legacyId === currentUserId) return null;

  const mockDb = parseJson<{
    profiles?: Record<string, { profile?: Record<string, unknown> }>;
    user_data?: Record<string, { user_id?: string; key?: string; value?: unknown }>;
  }>(storage.getItem(MOCK_DB_KEY));

  const mockStudentsRaw = mockDb?.user_data?.[`${legacyId}::${STUDENTS_KEY}`]?.value;
  const scopedStudentsRaw = parseJson<unknown>(storage.getItem(`${STUDENTS_KEY}:${legacyId}`));
  const students = mergeStudentLists(
    normalizeStudents(scopedStudentsRaw),
    normalizeStudents(mockStudentsRaw),
  );

  const mockNotesRaw = mockDb?.user_data?.[`${legacyId}::${CALENDAR_KEY}`]?.value;
  const scopedNotesRaw = parseJson<unknown>(storage.getItem(`${CALENDAR_KEY}:${legacyId}`));
  const calendarNotes = mergeCalendarNotes(
    normalizeNotes(scopedNotesRaw),
    normalizeNotes(mockNotesRaw),
  );

  const rawProf = mockDb?.profiles?.[legacyId]?.profile;
  const profile: LegacyProfilePatch | null =
    rawProf && typeof rawProf === "object"
      ? {
          ...(typeof rawProf.fullName === "string" && rawProf.fullName
            ? { fullName: rawProf.fullName }
            : {}),
          ...(typeof rawProf.subject === "string" && rawProf.subject
            ? { subject: rawProf.subject }
            : {}),
          ...(typeof rawProf.city === "string" && rawProf.city ? { city: rawProf.city } : {}),
          ...(typeof rawProf.bio === "string" && rawProf.bio ? { bio: rawProf.bio } : {}),
          ...(typeof rawProf.phone === "string" && rawProf.phone ? { phone: rawProf.phone } : {}),
          ...(typeof rawProf.nickname === "string" && rawProf.nickname
            ? { nickname: rawProf.nickname }
            : {}),
        }
      : null;

  const hasProfileData = Boolean(profile && Object.keys(profile).length > 0);
  if (students.length === 0 && Object.keys(calendarNotes).length === 0 && !hasProfileData) {
    return null;
  }

  return {
    sourceLabel: cleanEmail,
    students,
    calendarNotes,
    profile: hasProfileData ? profile : null,
  };
}
