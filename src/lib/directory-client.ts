import { isSupabaseCloudConfigured, supabase } from "@/integrations/supabase/client";
import {
  applyBanState,
  applyPlanGrant,
  effectiveSubscription,
  FREE_SUBSCRIPTION,
  generateProfileId,
  isAdminEmail,
  isPlanLockedByAdmin,
  isSixDigitProfileId,
  normalizeProfileId,
  type AdminAuditEntry,
  type DirectoryUser,
  type PlanId,
  type SubscriptionInfo,
} from "./admin-logic";

const LOCAL_DIR_KEY = "digital-tutor.directory.v1";
const LOCAL_AUDIT_KEY = "digital-tutor.admin-audit.v1";
export const DIRECTORY_UPDATED_EVENT = "digital-tutor:directory-updated";

function emitDirectoryUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(DIRECTORY_UPDATED_EVENT));
  }
}

function readLocalDirectory(): Record<string, DirectoryUser> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_DIR_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DirectoryUser>;
    const cleaned: Record<string, DirectoryUser> = {};
    for (const [k, u] of Object.entries(parsed)) {
      if (!k.startsWith("seed-tutor-") && !u.userId?.startsWith("seed-tutor-")) {
        cleaned[k] = u;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

function writeLocalDirectory(map: Record<string, DirectoryUser>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_DIR_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

function readLocalAudit(): AdminAuditEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_AUDIT_KEY);
    return raw ? (JSON.parse(raw) as AdminAuditEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAudit(entries: AdminAuditEntry[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_AUDIT_KEY, JSON.stringify(entries.slice(0, 100)));
  } catch {
    /* ignore */
  }
}

function upsertLocalUser(user: DirectoryUser) {
  const dir = readLocalDirectory();
  dir[user.userId] = user;
  writeLocalDirectory(dir);
}

function withSixDigitId(u: DirectoryUser): DirectoryUser {
  return {
    ...u,
    profileId: isSixDigitProfileId(u.profileId) ? u.profileId : generateProfileId(u.userId),
    subscription: effectiveSubscription(u.subscription),
  };
}

export function getLocalUserStatus(userId: string, email?: string | null): DirectoryUser | null {
  const dir = readLocalDirectory();
  if (dir[userId]) {
    return withSixDigitId(dir[userId]);
  }
  if (email) {
    const lower = email.trim().toLowerCase();
    for (const u of Object.values(dir)) {
      if (u.email.toLowerCase() === lower) {
        return withSixDigitId(u);
      }
    }
  }
  return null;
}

export function removeLocalDirectoryUser(
  userId: string,
  email?: string | null,
  emitEvent = true,
): void {
  const dir = readLocalDirectory();
  const lower = email?.trim().toLowerCase() ?? "";
  let changed = false;
  for (const [k, u] of Object.entries(dir)) {
    if (
      (userId && (k === userId || u.userId === userId)) ||
      (lower && u.email.toLowerCase() === lower)
    ) {
      delete dir[k];
      changed = true;
    }
  }
  if (changed) {
    writeLocalDirectory(dir);
    if (emitEvent) {
      emitDirectoryUpdated();
    }
  }
}

async function buildDirectoryHeaders(
  extra?: Record<string, string>,
): Promise<Record<string, string>> {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  try {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token) {
      headers["authorization"] = `Bearer ${token}`;
    }
    const email = data?.session?.user?.email;
    if (email && !headers["x-actor-email"]) {
      headers["x-actor-email"] = email;
    }
  } catch {
    /* ignore */
  }
  return headers;
}

export async function syncUserWithDirectory(input: {
  userId: string;
  email: string;
  fullName?: string;
  subject?: string;
  city?: string;
  subscription?: SubscriptionInfo;
}): Promise<DirectoryUser> {
  const profileId = generateProfileId(input.userId);
  const now = new Date().toISOString();
  const existing = getLocalUserStatus(input.userId, input.email);
  const admin = isAdminEmail(input.email);

  const localCandidate: DirectoryUser = {
    userId: input.userId,
    profileId: isSixDigitProfileId(existing?.profileId) ? existing!.profileId : profileId,
    email: input.email.trim().toLowerCase(),
    fullName: input.fullName !== undefined ? input.fullName : (existing?.fullName ?? ""),
    subject: input.subject !== undefined ? input.subject : (existing?.subject ?? ""),
    city: input.city !== undefined ? input.city : (existing?.city ?? ""),
    isAdmin: admin,
    banned: admin ? false : (existing?.banned ?? false),
    banReason: admin ? "" : (existing?.banReason ?? ""),
    bannedAt: admin ? null : (existing?.bannedAt ?? null),
    subscription: isPlanLockedByAdmin(existing?.subscription)
      ? effectiveSubscription(existing!.subscription)
      : input.subscription
        ? effectiveSubscription(input.subscription)
        : effectiveSubscription(existing?.subscription ?? { ...FREE_SUBSCRIPTION }),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  try {
    const headers = await buildDirectoryHeaders({
      "content-type": "application/json",
      "x-actor-email": input.email,
    });
    if (!isSupabaseCloudConfigured() || headers["authorization"]) {
      const res = await fetch("/api/directory", {
        method: "POST",
        headers,
        body: JSON.stringify({ action: "sync", ...input }),
      });
      if (res.ok) {
        const data = (await res.json()) as { status?: DirectoryUser };
        if (data.status) {
          upsertLocalUser(data.status);
          emitDirectoryUpdated();
          return data.status;
        }
      }
    }
  } catch {
    /* fallback to local cache */
  }

  upsertLocalUser(localCandidate);
  emitDirectoryUpdated();
  return localCandidate;
}

export async function fetchUserDirectoryStatus(
  userId: string,
  email?: string | null,
): Promise<DirectoryUser | null> {
  try {
    const params = new URLSearchParams();
    if (userId) params.set("userId", userId);
    if (email) params.set("email", email);
    const headers = await buildDirectoryHeaders(email ? { "x-actor-email": email } : undefined);
    if (!isSupabaseCloudConfigured() || headers["authorization"]) {
      const res = await fetch(`/api/directory?${params.toString()}`, { headers });
      if (res.ok) {
        const data = (await res.json()) as { status?: DirectoryUser | null };
        if (data.status) {
          upsertLocalUser(data.status);
          return data.status;
        }
      }
    }
  } catch {
    /* fallback to local */
  }
  return getLocalUserStatus(userId, email);
}

export async function fetchAdminDirectory(
  actorEmail: string,
): Promise<{ users: DirectoryUser[]; audit: AdminAuditEntry[] }> {
  const localUsers = readLocalDirectory();
  const localAudit = readLocalAudit();
  try {
    const headers = await buildDirectoryHeaders({ "x-actor-email": actorEmail });
    const res = await fetch("/api/directory?mode=admin", { headers });
    if (res.ok) {
      const data = (await res.json()) as { users: DirectoryUser[]; audit: AdminAuditEntry[] };
      const authoritative: Record<string, DirectoryUser> = {};
      for (const u of data.users) {
        authoritative[u.userId] = u;
      }
      writeLocalDirectory(authoritative);
      writeLocalAudit(data.audit);
      return {
        users: data.users
          .map((u) => ({ ...u, subscription: effectiveSubscription(u.subscription) }))
          .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
        audit: data.audit,
      };
    }
  } catch {
    /* fallback to local */
  }
  return {
    users: Object.values(localUsers)
      .map((u) => ({ ...u, subscription: effectiveSubscription(u.subscription) }))
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    audit: localAudit,
  };
}

export async function adminDeleteUser(params: {
  actorEmail: string;
  userId: string;
  email?: string;
}): Promise<{ ok: true }> {
  const headers = await buildDirectoryHeaders({
    "content-type": "application/json",
    "x-actor-email": params.actorEmail,
  });
  const res = await fetch("/api/directory", {
    method: "POST",
    headers,
    body: JSON.stringify({
      action: "delete_user",
      targetIdentifier: params.userId,
      email: params.email ?? "",
    }),
  });
  if (!res.ok) {
    const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || "Failed to delete user");
  }
  removeLocalDirectoryUser(params.userId, params.email, true);
  return { ok: true };
}

export async function adminGrantUserPlan(params: {
  actorEmail: string;
  targetIdentifier: string;
  plan: PlanId;
  durationDays: number | null;
}): Promise<{ user: DirectoryUser; audit: AdminAuditEntry }> {
  const headers = await buildDirectoryHeaders({
    "content-type": "application/json",
    "x-actor-email": params.actorEmail,
  });
  const res = await fetch("/api/directory", {
    method: "POST",
    headers,
    body: JSON.stringify({
      action: "grant_plan",
      targetIdentifier: params.targetIdentifier,
      plan: params.plan,
      durationDays: params.durationDays,
    }),
  });

  if (res.ok) {
    const data = (await res.json()) as { user: DirectoryUser; audit: AdminAuditEntry };
    upsertLocalUser(data.user);
    writeLocalAudit([data.audit, ...readLocalAudit()]);
    emitDirectoryUpdated();
    return data;
  }

  // Fallback for local-only user if not on server yet
  const dir = readLocalDirectory();
  const norm = normalizeProfileId(params.targetIdentifier);
  const target =
    dir[params.targetIdentifier] ??
    Object.values(dir).find(
      (u) =>
        u.profileId === norm || u.email.toLowerCase() === params.targetIdentifier.toLowerCase(),
    );
  if (!target) {
    const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || "User not found");
  }
  const result = applyPlanGrant(target, {
    plan: params.plan,
    durationDays: params.durationDays,
    actorEmail: params.actorEmail,
  });
  upsertLocalUser(result.user);
  writeLocalAudit([result.audit, ...readLocalAudit()]);
  emitDirectoryUpdated();
  return result;
}

export async function adminToggleUserBan(params: {
  actorEmail: string;
  targetIdentifier: string;
  banned: boolean;
  reason?: string;
}): Promise<{ user: DirectoryUser; audit: AdminAuditEntry }> {
  const trimmedReason = (params.reason ?? "").trim();
  if (params.banned && !trimmedReason) {
    throw new Error("Ban reason is required");
  }

  const headers = await buildDirectoryHeaders({
    "content-type": "application/json",
    "x-actor-email": params.actorEmail,
  });
  const res = await fetch("/api/directory", {
    method: "POST",
    headers,
    body: JSON.stringify({
      action: params.banned ? "ban" : "unban",
      targetIdentifier: params.targetIdentifier,
      reason: trimmedReason,
    }),
  });

  if (res.ok) {
    const data = (await res.json()) as { user: DirectoryUser; audit: AdminAuditEntry };
    upsertLocalUser(data.user);
    writeLocalAudit([data.audit, ...readLocalAudit()]);
    emitDirectoryUpdated();
    return data;
  }

  if (res.status === 400 || res.status === 403 || res.status === 409) {
    const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || "Action failed");
  }

  const dir = readLocalDirectory();
  const norm = normalizeProfileId(params.targetIdentifier);
  const target =
    dir[params.targetIdentifier] ??
    Object.values(dir).find(
      (u) =>
        u.profileId === norm || u.email.toLowerCase() === params.targetIdentifier.toLowerCase(),
    );
  if (!target) {
    const errPayload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errPayload.error || "User not found");
  }
  const result = applyBanState(target, {
    banned: params.banned,
    reason: trimmedReason,
    actorEmail: params.actorEmail,
  });
  upsertLocalUser(result.user);
  writeLocalAudit([result.audit, ...readLocalAudit()]);
  emitDirectoryUpdated();
  return result;
}
