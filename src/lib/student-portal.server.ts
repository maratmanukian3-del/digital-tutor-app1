import "./env.server";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { hasSupabaseServiceDb } from "./directory.server";
import type { SupportedLanguage } from "./i18n-all";
import { buildStudentPortalSnapshot, type StudentPortalSnapshot } from "./student-portal";
import type { Student } from "./tutor-data";

const PORTAL_DIR = path.resolve(process.cwd(), ".data");
const PORTAL_FILE = path.join(PORTAL_DIR, "student-portals.json");

type LocalPortalRecord = {
  uid: string;
  sid: string;
  token: string;
  enabled: boolean;
  snapshot: StudentPortalSnapshot;
  updatedAt: string;
};

type LocalPortalStore = Record<string, LocalPortalRecord>;

let memoryPortals: LocalPortalStore | null = null;

function portalKey(uid: string, sid: string): string {
  return `${uid}::${sid}`;
}

function readLocalPortals(): LocalPortalStore {
  if (memoryPortals) return memoryPortals;
  try {
    if (fs.existsSync(PORTAL_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(PORTAL_FILE, "utf8")) as LocalPortalStore;
      if (parsed && typeof parsed === "object") {
        memoryPortals = parsed;
        return memoryPortals;
      }
    }
  } catch {
    /* ignore broken cache */
  }
  memoryPortals = {};
  return memoryPortals;
}

function writeLocalPortals(store: LocalPortalStore): void {
  memoryPortals = store;
  try {
    fs.mkdirSync(PORTAL_DIR, { recursive: true });
    fs.writeFileSync(PORTAL_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch {
    /* ignore write error on read-only fs */
  }
}

function constantTimeTokenMatch(expected: string | undefined, provided: string): boolean {
  const a = (expected ?? "").trim();
  const b = provided.trim();
  if (!a || !b) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function saveLocalStudentPortalRecord(params: {
  uid: string;
  sid: string;
  token: string;
  enabled: boolean;
  snapshot: StudentPortalSnapshot;
}): void {
  const store = readLocalPortals();
  store[portalKey(params.uid, params.sid)] = {
    uid: params.uid,
    sid: params.sid,
    token: params.token,
    enabled: params.enabled,
    snapshot: params.snapshot,
    updatedAt: new Date().toISOString(),
  };
  writeLocalPortals(store);
}

export function removeLocalPortalsForUser(uid: string): void {
  const cleanUid = uid.trim();
  if (!cleanUid) return;
  const store = readLocalPortals();
  let changed = false;
  for (const [k, record] of Object.entries(store)) {
    if (record.uid === cleanUid || k.startsWith(`${cleanUid}::`)) {
      delete store[k];
      changed = true;
    }
  }
  if (changed) {
    writeLocalPortals(store);
  }
}

export type PortalLookupResult =
  | { ok: true; snapshot: StudentPortalSnapshot }
  | { ok: false; status: 403 | 404 | 503; reason: "revoked" | "unavailable" };

export async function fetchLiveStudentPortalSnapshot(params: {
  uid: string;
  sid: string;
  token: string;
}): Promise<PortalLookupResult> {
  const uid = params.uid.trim();
  const sid = params.sid.trim();
  const token = params.token.trim();

  if (!uid || !sid || !token) {
    return { ok: false, status: 404, reason: "unavailable" };
  }

  if (hasSupabaseServiceDb()) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const [studentsRes, profileRes] = await Promise.all([
        supabaseAdmin
          .from("user_data")
          .select("value")
          .eq("user_id", uid)
          .eq("key", "tutorflow.students.v2")
          .maybeSingle(),
        supabaseAdmin.from("profiles").select("profile, settings").eq("id", uid).maybeSingle(),
      ]);

      const rawStudents = studentsRes.data?.value;
      if (!Array.isArray(rawStudents)) {
        return { ok: false, status: 404, reason: "unavailable" };
      }

      const student = (rawStudents as unknown as Student[]).find((item) => item?.id === sid);
      if (!student) {
        return { ok: false, status: 403, reason: "revoked" };
      }

      if (student.portalEnabled === false) {
        return { ok: false, status: 403, reason: "revoked" };
      }

      if (!constantTimeTokenMatch(student.portalToken, token)) {
        return { ok: false, status: 403, reason: "revoked" };
      }

      const profileJson =
        (profileRes.data?.profile as Record<string, unknown> | null | undefined) ?? {};
      const settingsJson =
        (profileRes.data?.settings as Record<string, unknown> | null | undefined) ?? {};

      const fullName = typeof profileJson.fullName === "string" ? profileJson.fullName : "";
      const nickname = typeof profileJson.nickname === "string" ? profileJson.nickname : "";
      const tutorName = fullName.trim() || nickname.trim() || "Digital Tutor";
      const tutorSubject = typeof profileJson.subject === "string" ? profileJson.subject : "";
      const showContacts = profileJson.showContacts !== false;
      const tutorEmail =
        showContacts && typeof profileJson.email === "string" ? profileJson.email : "";
      const tutorPhone =
        showContacts && typeof profileJson.phone === "string" ? profileJson.phone : "";
      const currency =
        typeof settingsJson.currency === "string" && settingsJson.currency
          ? settingsJson.currency
          : "UAH";
      const language =
        typeof settingsJson.language === "string"
          ? (settingsJson.language as SupportedLanguage)
          : undefined;

      const snapshot = buildStudentPortalSnapshot({
        student,
        tutorUserId: uid,
        tutorName,
        tutorSubject,
        tutorEmail,
        tutorPhone,
        currency,
        language,
        now: new Date(),
      });

      return { ok: true, snapshot };
    } catch {
      return { ok: false, status: 503, reason: "unavailable" };
    }
  }

  const store = readLocalPortals();
  const record = store[portalKey(uid, sid)];
  if (!record) {
    return { ok: false, status: 404, reason: "unavailable" };
  }
  if (!record.enabled || !constantTimeTokenMatch(record.token, token)) {
    return { ok: false, status: 403, reason: "revoked" };
  }
  return { ok: true, snapshot: record.snapshot };
}
