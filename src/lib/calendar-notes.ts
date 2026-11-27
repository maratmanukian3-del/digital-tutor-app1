export const CALENDAR_NOTES_STORAGE_KEY = "tutorflow.calendar";
export const CALENDAR_NOTES_UPDATED_EVENT = "digital-tutor.calendar-notes-updated";

export function loadCalendarNotes(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CALENDAR_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

export function saveCalendarNote(dateKey: string, text: string): Record<string, string> {
  const prev = loadCalendarNotes();
  const next = { ...prev };
  const trimmed = text.trim();
  if (trimmed) next[dateKey] = trimmed;
  else delete next[dateKey];

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CALENDAR_NOTES_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(CALENDAR_NOTES_UPDATED_EVENT));
    } catch {
      /* ignore */
    }
  }
  return next;
}
