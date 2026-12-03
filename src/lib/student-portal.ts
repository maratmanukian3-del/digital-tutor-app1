import type { SupportedLanguage } from "./i18n-all";
import { normalizeDurationMin } from "./lesson-time";
import { addDays, iso, lessonsOnDate, paymentCycleSummary, type Student } from "./tutor-data";

export type StudentPortalLesson = {
  date: string;
  time: string;
  rescheduledFrom?: string;
};

export type StudentPortalPaymentStatus = "paid" | "partial" | "due" | "overdue";

export type StudentPortalSnapshot = {
  v: 1;
  uid?: string;
  sid: string;
  k?: string;
  en?: boolean;
  sn: string;
  lv?: string;
  tn: string;
  ts?: string;
  te?: string;
  tp?: string;
  cur: string;
  lang?: SupportedLanguage;
  dur?: number;
  hw: string;
  hwd?: string;
  hws: boolean;
  mat?: string;
  ul: StudentPortalLesson[];
  pay: {
    amt: number;
    paid: number;
    debt: number;
    status: StudentPortalPaymentStatus;
    due: string | null;
    daysOverdue: number;
    daysUntil: number | null;
    price: number;
  };
  upd: string;
};

const PORTAL_TOKEN_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function generateStudentPortalToken(length = 14): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis.crypto !== "undefined" && globalThis.crypto.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let token = "";
  for (let i = 0; i < length; i += 1) {
    token += PORTAL_TOKEN_ALPHABET[bytes[i] % PORTAL_TOKEN_ALPHABET.length];
  }
  return token;
}

export function ensureStudentPortalToken(existing?: string): string {
  const trimmed = (existing ?? "").trim();
  if (/^[a-zA-Z0-9_-]{8,64}$/.test(trimmed)) return trimmed;
  return generateStudentPortalToken();
}

export function isStudentPortalEnabled(student: Pick<Student, "portalEnabled">): boolean {
  return student.portalEnabled !== false;
}

function resolvePortalPaymentStatus(
  summary: ReturnType<typeof paymentCycleSummary>,
): StudentPortalPaymentStatus {
  if (summary.paid || summary.remaining <= 0) return "paid";
  if (summary.daysOverdue > 0 || summary.debt > 0) return "overdue";
  if (summary.paidInCycle > 0) return "partial";
  return "due";
}

export function collectUpcomingStudentLessons(
  student: Student,
  now: Date,
  lookaheadDays = 21,
): StudentPortalLesson[] {
  const out: StudentPortalLesson[] = [];
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const todayIso = iso(startDay);

  for (let offset = 0; offset <= lookaheadDays; offset += 1) {
    const dayDate = addDays(startDay, offset);
    const dateKey = iso(dayDate);
    const dayLessons = lessonsOnDate([student], dayDate);
    for (const entry of dayLessons) {
      if (dateKey === todayIso) {
        const [hh, mm] = (entry.time || "12:00").split(":").map(Number);
        const lessonMin = (Number.isFinite(hh) ? hh : 12) * 60 + (Number.isFinite(mm) ? mm : 0);
        const alreadyMarked = Boolean(
          entry.completedLessons?.[dateKey] !== undefined ||
          (entry.done && entry.doneDate === dateKey),
        );
        if (alreadyMarked && lessonMin < nowMin) continue;
      }
      out.push({
        date: dateKey,
        time: entry.time || "12:00",
        ...(entry.rescheduledFrom ? { rescheduledFrom: entry.rescheduledFrom } : {}),
      });
    }
  }

  return out;
}

export function buildStudentPortalSnapshot(params: {
  student: Student;
  tutorUserId?: string;
  tutorName: string;
  tutorSubject?: string;
  tutorEmail?: string;
  tutorPhone?: string;
  currency: string;
  language?: SupportedLanguage;
  now?: Date;
  lookaheadDays?: number;
}): StudentPortalSnapshot {
  const {
    student,
    tutorUserId,
    tutorName,
    tutorSubject,
    tutorEmail,
    tutorPhone,
    currency,
    language,
    now = new Date(),
    lookaheadDays = 21,
  } = params;

  const summary = paymentCycleSummary(student, now);
  const token = student.portalToken ? student.portalToken.trim() : undefined;

  return {
    v: 1,
    ...(tutorUserId ? { uid: tutorUserId } : {}),
    sid: student.id,
    ...(token ? { k: token } : {}),
    en: student.portalEnabled !== false,
    sn: student.name,
    ...(student.level?.trim() ? { lv: student.level.trim() } : {}),
    tn: tutorName.trim() || "Tutor",
    ...(tutorSubject?.trim() ? { ts: tutorSubject.trim() } : {}),
    ...(tutorEmail?.trim() ? { te: tutorEmail.trim() } : {}),
    ...(tutorPhone?.trim() ? { tp: tutorPhone.trim() } : {}),
    cur: currency,
    ...(language ? { lang: language } : {}),
    dur: normalizeDurationMin(student.durationMin),
    hw: student.homework ?? "",
    ...(student.homeworkDate ? { hwd: student.homeworkDate } : {}),
    hws: Boolean(student.submitted),
    ...(student.materials?.trim() ? { mat: student.materials.trim() } : {}),
    ul: collectUpcomingStudentLessons(student, now, lookaheadDays),
    pay: {
      amt: summary.expected,
      paid: summary.paidInCycle,
      debt: summary.remaining,
      status: resolvePortalPaymentStatus(summary),
      due: summary.paid
        ? (summary.nextDate ?? summary.dueDate ?? null)
        : (summary.dueDate ?? summary.nextDate ?? null),
      daysOverdue: summary.daysOverdue,
      daysUntil: summary.daysUntilNext,
      price: student.price || 0,
    },
    upd: now.toISOString(),
  };
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let bin = "";
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): string {
  const pad = input.length % 4 ? "=".repeat(4 - (input.length % 4)) : "";
  const bin = atob(input.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodeStudentPortal(snapshot: StudentPortalSnapshot): string {
  try {
    return toBase64Url(JSON.stringify(snapshot));
  } catch {
    return "";
  }
}

export function decodeStudentPortal(hash: string): StudentPortalSnapshot | null {
  try {
    const raw = hash.replace(/^#/, "").trim();
    if (!raw) return null;
    const parsed = JSON.parse(fromBase64Url(raw)) as Partial<StudentPortalSnapshot> | null;
    if (
      !parsed ||
      parsed.v !== 1 ||
      typeof parsed.sid !== "string" ||
      typeof parsed.sn !== "string" ||
      typeof parsed.tn !== "string" ||
      !parsed.pay ||
      !Array.isArray(parsed.ul)
    ) {
      return null;
    }
    return parsed as StudentPortalSnapshot;
  } catch {
    return null;
  }
}

export function buildStudentPortalUrl(params: {
  origin: string;
  snapshot: StudentPortalSnapshot;
}): string {
  const encoded = encodeStudentPortal(params.snapshot);
  const base = params.origin.replace(/\/+$/, "");
  const query = new URLSearchParams();
  if (params.snapshot.uid && params.snapshot.k) {
    query.set("u", params.snapshot.uid);
    query.set("s", params.snapshot.sid);
    query.set("k", params.snapshot.k);
  }
  const qs = query.toString();
  return `${base}/s${qs ? `?${qs}` : ""}${encoded ? `#${encoded}` : ""}`;
}

export function buildStudentPortalShareMessage(params: {
  studentName: string;
  url: string;
  language: SupportedLanguage;
}): string {
  const name = params.studentName.trim();
  const byLang: Record<SupportedLanguage, string> = {
    ru: `Здравствуйте! Персональный кабинет ученика (${name}) — расписание ближайших уроков, домашнее задание и оплаты:\n${params.url}`,
    uk: `Вітаю! Персональний кабінет учня (${name}) — розклад найближчих уроків, домашнє завдання та оплати:\n${params.url}`,
    en: `Hi! Here is the personal student & parent portal for ${name} — upcoming lessons, homework, and payment status:\n${params.url}`,
    zh: `您好！这是 ${name} 的个人学习与家长页面，可查看近期课程、家庭作业与付款状态：\n${params.url}`,
    fr: `Bonjour ! Voici l'espace personnel élève/parent pour ${name} — prochains cours, devoirs et suivi des paiements :\n${params.url}`,
    es: `¡Hola! Aquí tienes el portal personal de ${name} con las próximas clases, tareas y estado de pagos:\n${params.url}`,
    de: `Hallo! Hier ist das persönliche Schüler- & Elternportal für ${name} — kommende Stunden, Hausaufgaben und Zahlungsstatus:\n${params.url}`,
  };
  return byLang[params.language] ?? byLang.en;
}
