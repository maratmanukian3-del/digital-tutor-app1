import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  applyBanState,
  applyPlanGrant,
  effectiveSubscription,
  ensureUniqueProfileId,
  FREE_SUBSCRIPTION,
  isAdminEmail,
  isSixDigitProfileId,
  normalizeProfileId,
  type AdminAuditEntry,
  type DirectoryUser,
  type PlanId,
  type SubscriptionInfo,
} from "./admin-logic";

type DirectoryStore = {
  users: Record<string, DirectoryUser>;
  audit: AdminAuditEntry[];
};

const DATA_DIR = path.resolve(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "directory.json");

export type VerifiedActor =
  | {
      authenticated: true;
      mode: "supabase" | "local";
      userId: string;
      email: string;
      isAdmin: boolean;
    }
  | {
      authenticated: false;
      error: string;
      status: 401 | 403;
    };

export function hasSupabaseServerAuth(): boolean {
  return Boolean(
    process.env["SUPABASE_URL"] &&
    (process.env["SUPABASE_PUBLISHABLE_KEY"] || process.env["SUPABASE_SERVICE_ROLE_KEY"]),
  );
}

export function hasSupabaseServiceDb(): boolean {
  return Boolean(process.env["SUPABASE_URL"] && process.env["SUPABASE_SERVICE_ROLE_KEY"]);
}

export async function verifyDirectoryActor(request: Request): Promise<VerifiedActor> {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (hasSupabaseServerAuth()) {
    if (!token) {
      return { authenticated: false, error: "Unauthorized: Bearer token required", status: 401 };
    }
    const url = process.env["SUPABASE_URL"]!;
    const key = (process.env["SUPABASE_PUBLISHABLE_KEY"] ||
      process.env["SUPABASE_SERVICE_ROLE_KEY"])!;
    const client = createClient(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser(token);
    if (error || !data?.user) {
      return { authenticated: false, error: "Unauthorized: invalid session token", status: 401 };
    }
    const email = (data.user.email ?? "").trim().toLowerCase();
    return {
      authenticated: true,
      mode: "supabase",
      userId: data.user.id,
      email,
      isAdmin: isAdminEmail(email),
    };
  }

  // Local preview fallback (only active when Supabase env vars are unset)
  const actorEmail = (request.headers.get("x-actor-email") ?? "").trim().toLowerCase();
  const tokenUserId = token.startsWith("mock-token-") ? token.slice("mock-token-".length) : "";
  const storeUser = tokenUserId ? readStore().users[tokenUserId] : undefined;
  const resolvedEmail = storeUser?.email?.toLowerCase() || actorEmail;
  if (!resolvedEmail && !tokenUserId) {
    return { authenticated: false, error: "Unauthorized", status: 401 };
  }
  return {
    authenticated: true,
    mode: "local",
    userId: tokenUserId || storeUser?.userId || "",
    email: resolvedEmail,
    isAdmin: isAdminEmail(resolvedEmail),
  };
}

function createSeedUsers(): Record<string, DirectoryUser> {
  const now = "2026-11-20T10:00:00.000Z";
  const seedList: Omit<DirectoryUser, "profileId">[] = [
    {
      userId: "seed-tutor-anna",
      email: "anna.math@example.com",
      fullName: "Анна Коваленко",
      subject: "Математика",
      city: "Киев",
      isAdmin: false,
      banned: false,
      banReason: "",
      bannedAt: null,
      subscription: { ...FREE_SUBSCRIPTION },
      createdAt: now,
      updatedAt: now,
    },
    {
      userId: "seed-tutor-dmitry",
      email: "dmitry.eng@example.com",
      fullName: "Дмитрий Соколов",
      subject: "Английский язык",
      city: "Львов",
      isAdmin: false,
      banned: false,
      banReason: "",
      bannedAt: null,
      subscription: {
        plan: "premium",
        period: "month",
        startedAt: "2026-11-10T10:00:00.000Z",
        expiresAt: "2026-12-10T10:00:00.000Z",
        demo: false,
        grantedByAdmin: true,
        lifetime: false,
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      userId: "seed-tutor-olga",
      email: "olga.music@example.com",
      fullName: "Ольга Петрова",
      subject: "Фортепиано",
      city: "Одесса",
      isAdmin: false,
      banned: false,
      banReason: "",
      bannedAt: null,
      subscription: { ...FREE_SUBSCRIPTION },
      createdAt: now,
      updatedAt: now,
    },
  ];

  const out: Record<string, DirectoryUser> = {};
  const taken: string[] = [];
  for (const item of seedList) {
    const profileId = ensureUniqueProfileId(item.userId, taken);
    taken.push(profileId);
    out[item.userId] = {
      ...item,
      profileId,
    };
  }
  return out;
}

let memoryStore: DirectoryStore | null = null;

function readStore(): DirectoryStore {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<DirectoryStore>;
      if (parsed && typeof parsed === "object" && parsed.users) {
        const users: Record<string, DirectoryUser> = {};
        const taken = new Set<string>();
        for (const [k, u] of Object.entries(parsed.users)) {
          const uid = u.userId || k;
          const profileId =
            isSixDigitProfileId(u.profileId) && !taken.has(u.profileId)
              ? u.profileId
              : ensureUniqueProfileId(uid, taken);
          taken.add(profileId);
          users[k] = {
            ...u,
            profileId,
          };
        }
        memoryStore = {
          users,
          audit: Array.isArray(parsed.audit) ? parsed.audit : [],
        };
        return memoryStore;
      }
    }
  } catch (err) {
    console.warn("[DirectoryServer] Failed to read directory file, using seed:", err);
  }
  memoryStore = {
    users: createSeedUsers(),
    audit: [],
  };
  writeStore(memoryStore);
  return memoryStore;
}

function writeStore(store: DirectoryStore) {
  memoryStore = store;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), "utf8");
  } catch (err) {
    console.warn("[DirectoryServer] Could not persist directory file:", err);
  }
}

type DbDirectoryRow = {
  user_id: string;
  profile_id: string;
  email: string;
  full_name: string;
  subject: string;
  city: string;
  is_admin: boolean;
  banned: boolean;
  ban_reason: string;
  banned_at: string | null;
  subscription: SubscriptionInfo;
  created_at: string;
  updated_at: string;
};

type DbAuditRow = {
  id: string;
  at: string;
  actor_email: string;
  target_profile_id: string;
  target_email: string;
  action: AdminAuditEntry["action"];
  detail: string;
};

function fromDbRow(row: DbDirectoryRow): DirectoryUser {
  return {
    userId: row.user_id,
    profileId: row.profile_id,
    email: row.email,
    fullName: row.full_name ?? "",
    subject: row.subject ?? "",
    city: row.city ?? "",
    isAdmin: Boolean(row.is_admin),
    banned: Boolean(row.banned),
    banReason: row.ban_reason ?? "",
    bannedAt: row.banned_at ?? null,
    subscription: effectiveSubscription(row.subscription),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toDbRow(u: DirectoryUser): DbDirectoryRow {
  return {
    user_id: u.userId,
    profile_id: u.profileId,
    email: u.email,
    full_name: u.fullName,
    subject: u.subject,
    city: u.city,
    is_admin: u.isAdmin,
    banned: u.banned,
    ban_reason: u.banReason,
    banned_at: u.bannedAt,
    subscription: u.subscription,
    created_at: u.createdAt,
    updated_at: u.updatedAt,
  };
}

async function getAdminDb() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export function findUserByIdentifier(identifier: string): DirectoryUser | null {
  const store = readStore();
  if (store.users[identifier]) return store.users[identifier];
  const normId = normalizeProfileId(identifier);
  const lower = identifier.trim().toLowerCase();
  for (const user of Object.values(store.users)) {
    if (user.profileId === normId) return user;
    if (user.email.toLowerCase() === lower) return user;
  }
  return null;
}

export async function syncDirectoryUser(input: {
  userId: string;
  email: string;
  fullName?: string;
  subject?: string;
  city?: string;
  subscription?: SubscriptionInfo;
}): Promise<DirectoryUser> {
  if (hasSupabaseServiceDb()) {
    try {
      const db = await getAdminDb();
      const normalizedEmail = input.email.trim().toLowerCase();
      const { data: allRows } = await db.from("directory_users" as never).select("*");
      const rows = ((allRows as unknown as DbDirectoryRow[] | null) ?? []).map(fromDbRow);
      const existing =
        rows.find((u) => u.userId === input.userId) ??
        rows.find((u) => u.email.toLowerCase() === normalizedEmail);
      const takenIds = rows.filter((u) => u.userId !== existing?.userId).map((u) => u.profileId);
      const key = existing?.userId ?? input.userId;
      const profileId =
        isSixDigitProfileId(existing?.profileId) && !takenIds.includes(existing!.profileId)
          ? existing!.profileId
          : ensureUniqueProfileId(key, takenIds);
      const admin = isAdminEmail(normalizedEmail);
      const now = new Date().toISOString();
      const keepAdminSub = existing?.subscription?.grantedByAdmin === true;
      const nextSub = keepAdminSub
        ? effectiveSubscription(existing.subscription)
        : input.subscription
          ? effectiveSubscription(input.subscription)
          : (existing?.subscription ?? { ...FREE_SUBSCRIPTION });

      const next: DirectoryUser = {
        userId: key,
        profileId,
        email: normalizedEmail,
        fullName: input.fullName !== undefined ? input.fullName : (existing?.fullName ?? ""),
        subject: input.subject !== undefined ? input.subject : (existing?.subject ?? ""),
        city: input.city !== undefined ? input.city : (existing?.city ?? ""),
        isAdmin: admin,
        banned: admin ? false : (existing?.banned ?? false),
        banReason: admin ? "" : (existing?.banReason ?? ""),
        bannedAt: admin ? null : (existing?.bannedAt ?? null),
        subscription: nextSub,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      await db.from("directory_users" as never).upsert(toDbRow(next) as never);
      return next;
    } catch (err) {
      console.warn("[DirectoryServer] Supabase DB sync fallback:", err);
    }
  }

  const store = readStore();
  const now = new Date().toISOString();
  const existing = store.users[input.userId] ?? findUserByIdentifier(input.email);
  const key = existing?.userId ?? input.userId;
  const takenIds = Object.values(store.users)
    .filter((u) => u.userId !== key)
    .map((u) => u.profileId);
  const profileId =
    isSixDigitProfileId(existing?.profileId) && !takenIds.includes(existing!.profileId)
      ? existing!.profileId
      : ensureUniqueProfileId(key, takenIds);
  const admin = isAdminEmail(input.email);

  const keepAdminSub = existing?.subscription?.grantedByAdmin === true;
  const nextSub = keepAdminSub
    ? effectiveSubscription(existing.subscription)
    : input.subscription
      ? effectiveSubscription(input.subscription)
      : (existing?.subscription ?? { ...FREE_SUBSCRIPTION });

  const next: DirectoryUser = {
    userId: key,
    profileId,
    email: input.email.trim().toLowerCase(),
    fullName: input.fullName !== undefined ? input.fullName : (existing?.fullName ?? ""),
    subject: input.subject !== undefined ? input.subject : (existing?.subject ?? ""),
    city: input.city !== undefined ? input.city : (existing?.city ?? ""),
    isAdmin: admin,
    banned: admin ? false : (existing?.banned ?? false),
    banReason: admin ? "" : (existing?.banReason ?? ""),
    bannedAt: admin ? null : (existing?.bannedAt ?? null),
    subscription: nextSub,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  store.users[key] = next;
  writeStore(store);
  return next;
}

export async function getUserDirectoryStatus(
  userId: string,
  email?: string | null,
): Promise<DirectoryUser | null> {
  if (hasSupabaseServiceDb()) {
    try {
      const db = await getAdminDb();
      const byId = userId
        ? await db
            .from("directory_users" as never)
            .select("*")
            .eq("user_id", userId)
            .maybeSingle()
        : { data: null };
      let row = byId.data as unknown as DbDirectoryRow | null;
      if (!row && email) {
        const byEmail = await db
          .from("directory_users" as never)
          .select("*")
          .eq("email", email.trim().toLowerCase())
          .maybeSingle();
        row = byEmail.data as unknown as DbDirectoryRow | null;
      }
      if (row) return fromDbRow(row);
    } catch (err) {
      console.warn("[DirectoryServer] Supabase DB read fallback:", err);
    }
  }

  const found = findUserByIdentifier(userId) ?? (email ? findUserByIdentifier(email) : null);
  if (!found) return null;
  const effective = effectiveSubscription(found.subscription);
  if (effective.plan !== found.subscription.plan) {
    const store = readStore();
    const updated = { ...found, subscription: effective, updatedAt: new Date().toISOString() };
    store.users[found.userId] = updated;
    writeStore(store);
    return updated;
  }
  return found;
}

export async function listDirectoryForAdmin(): Promise<{
  users: DirectoryUser[];
  audit: AdminAuditEntry[];
}> {
  if (hasSupabaseServiceDb()) {
    try {
      const db = await getAdminDb();
      const [usersRes, auditRes] = await Promise.all([
        db
          .from("directory_users" as never)
          .select("*")
          .order("updated_at", { ascending: false }),
        db
          .from("admin_audit_log" as never)
          .select("*")
          .order("at", { ascending: false })
          .limit(50),
      ]);
      const users = ((usersRes.data as unknown as DbDirectoryRow[] | null) ?? []).map(fromDbRow);
      const audit = ((auditRes.data as unknown as DbAuditRow[] | null) ?? []).map((a) => ({
        id: a.id,
        at: a.at,
        actorEmail: a.actor_email,
        targetProfileId: a.target_profile_id,
        targetEmail: a.target_email,
        action: a.action,
        detail: a.detail,
      }));
      return { users, audit };
    } catch (err) {
      console.warn("[DirectoryServer] Supabase DB admin list fallback:", err);
    }
  }

  const store = readStore();
  const users = Object.values(store.users)
    .map((u) => ({
      ...u,
      subscription: effectiveSubscription(u.subscription),
    }))
    .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return { users, audit: store.audit.slice(0, 50) };
}

export async function adminGrantPlan(params: {
  actorEmail: string;
  targetIdentifier: string;
  plan: PlanId;
  durationDays: number | null;
}): Promise<{ user: DirectoryUser; audit: AdminAuditEntry }> {
  if (!isAdminEmail(params.actorEmail)) {
    throw new Error("Forbidden: admin access required");
  }

  if (hasSupabaseServiceDb()) {
    try {
      const db = await getAdminDb();
      const { data: allRows } = await db.from("directory_users" as never).select("*");
      const users = ((allRows as unknown as DbDirectoryRow[] | null) ?? []).map(fromDbRow);
      const norm = normalizeProfileId(params.targetIdentifier);
      const lower = params.targetIdentifier.trim().toLowerCase();
      const target = users.find(
        (u) =>
          u.userId === params.targetIdentifier ||
          u.profileId === norm ||
          u.email.toLowerCase() === lower,
      );
      if (target) {
        const result = applyPlanGrant(target, {
          plan: params.plan,
          durationDays: params.durationDays,
          actorEmail: params.actorEmail,
        });
        await db.from("directory_users" as never).upsert(toDbRow(result.user) as never);
        await db.from("admin_audit_log" as never).insert({
          id: result.audit.id,
          at: result.audit.at,
          actor_email: result.audit.actorEmail,
          target_profile_id: result.audit.targetProfileId,
          target_email: result.audit.targetEmail,
          action: result.audit.action,
          detail: result.audit.detail,
        } as never);
        return result;
      }
    } catch (err) {
      console.warn("[DirectoryServer] Supabase DB grant fallback:", err);
    }
  }

  const target = findUserByIdentifier(params.targetIdentifier);
  if (!target) {
    throw new Error("User not found");
  }
  const store = readStore();
  const result = applyPlanGrant(target, {
    plan: params.plan,
    durationDays: params.durationDays,
    actorEmail: params.actorEmail,
  });
  store.users[target.userId] = result.user;
  store.audit = [result.audit, ...store.audit].slice(0, 100);
  writeStore(store);
  return result;
}

export async function adminSetBan(params: {
  actorEmail: string;
  targetIdentifier: string;
  banned: boolean;
  reason?: string;
}): Promise<{ user: DirectoryUser; audit: AdminAuditEntry }> {
  if (!isAdminEmail(params.actorEmail)) {
    throw new Error("Forbidden: admin access required");
  }

  if (hasSupabaseServiceDb()) {
    try {
      const db = await getAdminDb();
      const { data: allRows } = await db.from("directory_users" as never).select("*");
      const users = ((allRows as unknown as DbDirectoryRow[] | null) ?? []).map(fromDbRow);
      const norm = normalizeProfileId(params.targetIdentifier);
      const lower = params.targetIdentifier.trim().toLowerCase();
      const target = users.find(
        (u) =>
          u.userId === params.targetIdentifier ||
          u.profileId === norm ||
          u.email.toLowerCase() === lower,
      );
      if (target) {
        const result = applyBanState(target, {
          banned: params.banned,
          reason: params.reason,
          actorEmail: params.actorEmail,
        });
        await db.from("directory_users" as never).upsert(toDbRow(result.user) as never);
        await db.from("admin_audit_log" as never).insert({
          id: result.audit.id,
          at: result.audit.at,
          actor_email: result.audit.actorEmail,
          target_profile_id: result.audit.targetProfileId,
          target_email: result.audit.targetEmail,
          action: result.audit.action,
          detail: result.audit.detail,
        } as never);
        return result;
      }
    } catch (err) {
      console.warn("[DirectoryServer] Supabase DB ban fallback:", err);
    }
  }

  const target = findUserByIdentifier(params.targetIdentifier);
  if (!target) {
    throw new Error("User not found");
  }
  const store = readStore();
  const result = applyBanState(target, {
    banned: params.banned,
    reason: params.reason,
    actorEmail: params.actorEmail,
  });
  store.users[target.userId] = result.user;
  store.audit = [result.audit, ...store.audit].slice(0, 100);
  writeStore(store);
  return result;
}
