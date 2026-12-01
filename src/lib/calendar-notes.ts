import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { accountCacheKey } from "./cloud-state-values";

export const CALENDAR_NOTES_STORAGE_KEY = "tutorflow.calendar";
export const CALENDAR_NOTES_UPDATED_EVENT = "digital-tutor.calendar-notes-updated";

let writeQueue: Promise<void> = Promise.resolve();
let mutationVersion = 0;

function normalizeNotesMap(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === "string" && v.trim()) out[k] = v;
  }
  return out;
}

function enqueueRemoteSave(userId: string, notes: Record<string, string>) {
  const json = notes as unknown as Json;
  writeQueue = writeQueue
    .catch(() => undefined)
    .then(async () => {
      try {
        await supabase.from("user_data").upsert(
          {
            user_id: userId,
            key: CALENDAR_NOTES_STORAGE_KEY,
            value: json,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,key" },
        );
      } catch {
        /* ignore offline errors */
      }
    });
}

export function loadCalendarNotes(userId?: string | null): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(
      accountCacheKey(CALENDAR_NOTES_STORAGE_KEY, userId ?? null),
    );
    if (!raw) return {};
    return normalizeNotesMap(JSON.parse(raw));
  } catch {
    return {};
  }
}

export async function syncCalendarNotesFromCloud(
  userId?: string | null,
): Promise<Record<string, string>> {
  const local = loadCalendarNotes(userId);
  if (!userId) return local;
  const startVersion = mutationVersion;
  try {
    await writeQueue.catch(() => undefined);
    if (mutationVersion !== startVersion) return loadCalendarNotes(userId);
    const { data, error } = await supabase
      .from("user_data")
      .select("value")
      .eq("user_id", userId)
      .eq("key", CALENDAR_NOTES_STORAGE_KEY)
      .maybeSingle();
    if (error || mutationVersion !== startVersion) return loadCalendarNotes(userId);
    const remote = data ? normalizeNotesMap((data as { value: Json }).value) : {};
    if (Object.keys(remote).length === 0 && Object.keys(local).length > 0) {
      enqueueRemoteSave(userId, local);
      return local;
    }
    if (!data) return local;
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          accountCacheKey(CALENDAR_NOTES_STORAGE_KEY, userId),
          JSON.stringify(remote),
        );
        window.dispatchEvent(new CustomEvent(CALENDAR_NOTES_UPDATED_EVENT));
      } catch {
        /* ignore */
      }
    }
    return remote;
  } catch {
    return local;
  }
}

export function saveCalendarNote(
  dateKey: string,
  text: string,
  userId?: string | null,
): Record<string, string> {
  mutationVersion += 1;
  const prev = loadCalendarNotes(userId);
  const next = { ...prev };
  const trimmed = text.trim();
  if (trimmed) next[dateKey] = trimmed;
  else delete next[dateKey];

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        accountCacheKey(CALENDAR_NOTES_STORAGE_KEY, userId ?? null),
        JSON.stringify(next),
      );
      window.dispatchEvent(new CustomEvent(CALENDAR_NOTES_UPDATED_EVENT));
    } catch {
      /* ignore */
    }
  }
  if (userId) {
    enqueueRemoteSave(userId, next);
  }
  return next;
}

export function clearCalendarNotes(userId?: string | null): void {
  mutationVersion += 1;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(accountCacheKey(CALENDAR_NOTES_STORAGE_KEY, userId ?? null));
      window.localStorage.removeItem(CALENDAR_NOTES_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(CALENDAR_NOTES_UPDATED_EVENT));
    } catch {
      /* ignore */
    }
  }
  if (userId) {
    enqueueRemoteSave(userId, {});
  }
}
