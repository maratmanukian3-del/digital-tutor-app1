export type PlanId = "free" | "premium" | "pro";
export type Period = "month" | "year";

export type SubscriptionInfo = {
  plan: PlanId;
  period: Period;
  startedAt: string | null;
  expiresAt: string | null;
  demo: boolean;
  grantedByAdmin?: boolean;
  lifetime?: boolean;
};

export type DirectoryUser = {
  userId: string;
  profileId: string;
  email: string;
  fullName: string;
  subject: string;
  city: string;
  isAdmin: boolean;
  banned: boolean;
  banReason: string;
  bannedAt: string | null;
  subscription: SubscriptionInfo;
  createdAt: string;
  updatedAt: string;
};

export type AdminAuditEntry = {
  id: string;
  at: string;
  actorEmail: string;
  targetProfileId: string;
  targetEmail: string;
  action: "grant_plan" | "revoke_plan" | "ban" | "unban";
  detail: string;
};

export const DEFAULT_ADMIN_EMAILS = ["maratmanukian3@gmail.com"] as const;

export function getAdminEmails(): string[] {
  const extra =
    (typeof import.meta !== "undefined" && import.meta.env?.["VITE_ADMIN_EMAILS"]) ||
    (typeof process !== "undefined" && process.env?.["ADMIN_EMAILS"]) ||
    "";
  const parsed = String(extra)
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return Array.from(new Set([...DEFAULT_ADMIN_EMAILS, ...parsed]));
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  return getAdminEmails().includes(normalized);
}

export function isSixDigitProfileId(value?: string | null): boolean {
  return Boolean(value && /^\d{6}$/.test(value.trim()));
}

/**
 * Generates a deterministic, unique-style 6-digit numeric Profile ID
 * (e.g. `482917`) from a user's stable auth ID or seed.
 */
export function generateProfileId(seed: string): string {
  const clean = seed.trim() || "anonymous";
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < clean.length; i++) {
    const c = clean.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + (i + 1) * 131;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }

  let state = (h1 ^ (h2 >>> 1)) >>> 0;
  state = Math.imul(state ^ (state >>> 13), 0x5bd1e995) >>> 0;
  const num = 100000 + (state % 900000);
  return String(num);
}

/**
 * Guarantees uniqueness across all existing 6-digit IDs by stepping deterministically
 * if a hash collision ever occurs with another user.
 */
export function ensureUniqueProfileId(seed: string, takenIds: Iterable<string>): string {
  const taken = new Set<string>();
  for (const id of takenIds) {
    if (isSixDigitProfileId(id)) taken.add(id.trim());
  }
  const base = generateProfileId(seed);
  if (!taken.has(base)) return base;

  const startOffset = Number(base) - 100000;
  for (let step = 1; step < 900000; step++) {
    const candidate = String(100000 + ((startOffset + step * 7919) % 900000));
    if (!taken.has(candidate)) return candidate;
  }
  return base;
}

export function normalizeProfileId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 6 && /^[\s\d-]+$/.test(trimmed)) {
    return digits;
  }
  return trimmed.replace(/\s+/g, "");
}

export function computeSubscriptionExpiry(
  days: number | null,
  from: Date = new Date(),
): string | null {
  if (days === null) return null;
  if (!Number.isFinite(days) || days <= 0) {
    throw new Error("Duration days must be a positive number or null for lifetime");
  }
  const end = new Date(from.getTime());
  end.setUTCDate(end.getUTCDate() + Math.round(days));
  return end.toISOString();
}

export function isSubscriptionExpired(
  sub: Pick<SubscriptionInfo, "plan" | "expiresAt" | "lifetime"> | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!sub || sub.plan === "free") return false;
  if (sub.lifetime || sub.expiresAt === null) return false;
  const ts = Date.parse(sub.expiresAt);
  if (Number.isNaN(ts)) return false;
  return ts <= now.getTime();
}

export function daysUntilExpiry(
  sub: Pick<SubscriptionInfo, "plan" | "expiresAt" | "lifetime"> | null | undefined,
  now: Date = new Date(),
): number | null {
  if (!sub || sub.plan === "free" || sub.lifetime || !sub.expiresAt) return null;
  const ts = Date.parse(sub.expiresAt);
  if (Number.isNaN(ts)) return null;
  const diff = ts - now.getTime();
  if (diff <= 0) return 0;
  return Math.ceil(diff / 86_400_000);
}

export function isExpiringSoon(
  sub: Pick<SubscriptionInfo, "plan" | "expiresAt" | "lifetime"> | null | undefined,
  now: Date = new Date(),
  thresholdDays = 3,
): boolean {
  if (!sub || sub.plan === "free" || sub.lifetime || !sub.expiresAt) return false;
  if (isSubscriptionExpired(sub, now)) return false;
  const days = daysUntilExpiry(sub, now);
  return days !== null && days > 0 && days <= thresholdDays;
}

export function subscriptionAdminGrantSignature(
  sub:
    | Pick<SubscriptionInfo, "plan" | "startedAt" | "expiresAt" | "grantedByAdmin" | "lifetime">
    | null
    | undefined,
): string | null {
  if (!sub || !sub.grantedByAdmin || sub.plan === "free") return null;
  return `${sub.plan}:${sub.startedAt ?? ""}:${sub.lifetime ? "lifetime" : (sub.expiresAt ?? "")}`;
}

export function isPlanLockedByAdmin(
  sub:
    Pick<SubscriptionInfo, "plan" | "expiresAt" | "lifetime" | "grantedByAdmin"> | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!sub || !sub.grantedByAdmin || sub.plan === "free") return false;
  return !isSubscriptionExpired(sub, now);
}

function pluralRuDays(days: number): string {
  const mod10 = days % 10;
  const mod100 = days % 100;
  if (mod10 === 1 && mod100 !== 11) return "день";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "дня";
  return "дней";
}

function formatDateDots(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

export function formatGrantedDurationLabel(
  sub: Pick<SubscriptionInfo, "startedAt" | "expiresAt" | "lifetime">,
  tr?: (key: string) => string,
): string {
  if (sub.lifetime || !sub.expiresAt) return tr ? tr("sub_modal_forever") : "бессрочно";
  const endMs = Date.parse(sub.expiresAt);
  const startMs = sub.startedAt ? Date.parse(sub.startedAt) : NaN;
  if (Number.isNaN(endMs) || Number.isNaN(startMs)) return "";
  const days = Math.max(1, Math.round((endMs - startMs) / 86_400_000));
  if (days >= 360 && days <= 366) return tr ? tr("sub_modal_dur_year") : "на 1 год";
  if (days >= 178 && days <= 185) return tr ? tr("sub_modal_dur_6m") : "на 6 месяцев";
  if (days >= 88 && days <= 93) return tr ? tr("sub_modal_dur_3m") : "на 3 месяца";
  if (days >= 28 && days <= 31) return tr ? tr("sub_modal_dur_1m") : "на 1 месяц";
  if (tr) return tr("sub_modal_dur_days").replace("{n}", String(days));
  return `на ${days} ${pluralRuDays(days)}`;
}

export function formatGrantedPeriodRange(
  sub: Pick<SubscriptionInfo, "startedAt" | "expiresAt" | "lifetime">,
  tr?: (key: string) => string,
): string {
  const startDate = sub.startedAt ? new Date(sub.startedAt) : new Date();
  const startValid = !Number.isNaN(startDate.getTime());
  if (sub.lifetime || !sub.expiresAt) {
    if (!startValid) return tr ? tr("sub_modal_forever_cap") : "Бессрочно";
    const dateStr = formatDateDots(startDate);
    return tr
      ? tr("sub_modal_forever_from").replace("{date}", dateStr)
      : `Бессрочно (с ${dateStr})`;
  }
  const endDate = new Date(sub.expiresAt);
  if (Number.isNaN(endDate.getTime())) {
    return tr ? tr("sub_modal_forever_cap") : "Бессрочно";
  }
  const startStr = startValid ? formatDateDots(startDate) : "";
  const endStr = formatDateDots(endDate);
  if (startStr) return `${startStr} — ${endStr}`;
  return tr ? tr("sub_modal_until_short").replace("{date}", endStr) : `до ${endStr}`;
}

export const FREE_SUBSCRIPTION: SubscriptionInfo = {
  plan: "free",
  period: "month",
  startedAt: null,
  expiresAt: null,
  demo: true,
  grantedByAdmin: false,
  lifetime: false,
};

export function effectiveSubscription(
  sub: SubscriptionInfo | null | undefined,
  now: Date = new Date(),
): SubscriptionInfo {
  if (!sub || sub.plan === "free") {
    return { ...FREE_SUBSCRIPTION };
  }
  if (isSubscriptionExpired(sub, now)) {
    return { ...FREE_SUBSCRIPTION };
  }
  return {
    ...sub,
    lifetime: sub.lifetime ?? sub.expiresAt === null,
  };
}

export function matchesUserQuery(user: DirectoryUser, query: string): boolean {
  const raw = query.trim().toLowerCase();
  if (!raw) return true;
  const normId = normalizeProfileId(query).toLowerCase();
  const userIdNorm = user.profileId.toLowerCase();
  if (userIdNorm === normId || userIdNorm.includes(raw)) {
    return true;
  }
  if (user.email.toLowerCase().includes(raw)) return true;
  if (user.fullName.toLowerCase().includes(raw)) return true;
  if (user.userId.toLowerCase() === raw) return true;
  return false;
}

export function applyPlanGrant(
  target: DirectoryUser,
  params: { plan: PlanId; durationDays: number | null; actorEmail: string; now?: Date },
): { user: DirectoryUser; audit: AdminAuditEntry } {
  const now = params.now ?? new Date();
  const isoNow = now.toISOString();

  let nextSub: SubscriptionInfo;
  let action: AdminAuditEntry["action"];
  let detail: string;

  if (params.plan === "free") {
    nextSub = {
      ...FREE_SUBSCRIPTION,
      grantedByAdmin: true,
      demo: false,
    };
    action = "revoke_plan";
    detail = "Тариф сброшен до Free";
  } else {
    const expiresAt = computeSubscriptionExpiry(params.durationDays, now);
    const lifetime = expiresAt === null;
    const period: Period =
      params.durationDays !== null && params.durationDays >= 360 ? "year" : "month";
    nextSub = {
      plan: params.plan,
      period,
      startedAt: isoNow,
      expiresAt,
      demo: false,
      grantedByAdmin: true,
      lifetime,
    };
    action = "grant_plan";
    const planLabel = params.plan === "pro" ? "Premium Pro" : "Premium";
    detail = lifetime
      ? `Выдан ${planLabel} бессрочно`
      : `Выдан ${planLabel} на ${Math.round(params.durationDays!)} дн.`;
  }

  const user: DirectoryUser = {
    ...target,
    subscription: nextSub,
    updatedAt: isoNow,
  };

  const audit: AdminAuditEntry = {
    id: `aud_${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
    at: isoNow,
    actorEmail: params.actorEmail,
    targetProfileId: target.profileId,
    targetEmail: target.email,
    action,
    detail,
  };

  return { user, audit };
}

export function validateBanReason(reason?: string | null): string {
  const trimmed = (reason ?? "").trim();
  if (!trimmed) {
    throw new Error("Ban reason is required");
  }
  return trimmed;
}

export function applyBanState(
  target: DirectoryUser,
  params: { banned: boolean; reason?: string; actorEmail: string; now?: Date },
): { user: DirectoryUser; audit: AdminAuditEntry } {
  if (params.banned && target.isAdmin) {
    throw new Error("Cannot ban an administrator account");
  }
  const now = params.now ?? new Date();
  const isoNow = now.toISOString();
  const reason = params.banned ? validateBanReason(params.reason) : "";

  const user: DirectoryUser = {
    ...target,
    banned: params.banned,
    banReason: reason,
    bannedAt: params.banned ? isoNow : null,
    updatedAt: isoNow,
  };

  const audit: AdminAuditEntry = {
    id: `aud_${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
    at: isoNow,
    actorEmail: params.actorEmail,
    targetProfileId: target.profileId,
    targetEmail: target.email,
    action: params.banned ? "ban" : "unban",
    detail: params.banned ? `Заблокирован (${reason})` : "Разблокирован",
  };

  return { user, audit };
}

export function formatAdminAuditDetail(
  entry: Pick<AdminAuditEntry, "action" | "detail">,
  t: (key: string) => string,
): string {
  if (entry.action === "revoke_plan") {
    return t("adm_audit_revoked");
  }
  if (entry.action === "unban") {
    return t("adm_audit_unbanned");
  }
  if (entry.action === "ban") {
    const match = /^Заблокирован\s*\(([\s\S]+)\)$/.exec(entry.detail);
    if (match?.[1]) {
      return t("adm_audit_banned").replace("{reason}", match[1]);
    }
    return entry.detail;
  }
  if (entry.action === "grant_plan") {
    const foreverMatch = /^Выдан\s+(Premium Pro|Premium)\s+бессрочно$/.exec(entry.detail);
    if (foreverMatch) {
      return t("adm_audit_granted_forever").replace("{plan}", foreverMatch[1]);
    }
    const daysMatch = /^Выдан\s+(Premium Pro|Premium)\s+на\s+(\d+)\s+дн\.$/.exec(entry.detail);
    if (daysMatch) {
      return t("adm_audit_granted_days")
        .replace("{plan}", daysMatch[1])
        .replace("{n}", daysMatch[2]);
    }
  }
  return entry.detail;
}

export type PlanCapabilities = {
  /** Private Student & Parent Portal (/s links & sharing) */
  studentPortal: boolean;
  /** Flexible per-weekday start times */
  flexibleSchedule: boolean;
  /** Automatic overlap/conflict detection across student schedule & reschedules */
  conflictDetection: boolean;
  /** Local textbook / PDF / EPUB file uploads on student cards */
  fileUploads: boolean;
  /** Auto-complete lessons once scheduled end time passes */
  autoCompleteLessons: boolean;
  /** Auto-marking payments after due date & one-click Telegram debt reminders */
  fullFinances: boolean;
  /** .ics file download & 1-click Google Calendar integration from /calendar */
  calendarExport: boolean;
  /** Interactive daily & weekly income charts on Dashboard */
  incomeAnalytics: boolean;
  /** Hourly workload heatmap on Schedule */
  hourlyWorkload: boolean;
  /** Per-student Payment History modal & editable ledger */
  paymentHistory: boolean;
  /** Financial Report with CSV & HTML export */
  financialReport: boolean;
  /** Lesson & monthly billing reminders */
  tutorReminders: boolean;
};

export function getPlanCapabilities(plan: PlanId): PlanCapabilities {
  const isPremium = plan === "premium" || plan === "pro";
  const isPro = plan === "pro";
  return {
    studentPortal: isPremium,
    flexibleSchedule: true,
    conflictDetection: isPremium,
    fileUploads: true,
    autoCompleteLessons: isPremium,
    fullFinances: isPremium,
    calendarExport: isPremium,
    incomeAnalytics: isPro,
    hourlyWorkload: isPro,
    paymentHistory: isPro,
    financialReport: isPro,
    tutorReminders: isPro,
  };
}
