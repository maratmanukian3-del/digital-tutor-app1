import "./env.server";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { Sql } from "postgres";
import {
  applyBanState,
  applyPlanGrant,
  effectiveSubscription,
  ensureUniqueProfileId,
  FREE_SUBSCRIPTION,
  isAdminEmail,
  isPlanLockedByAdmin,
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

export function hasSupabasePostgres(): boolean {
  return Boolean(process.env["DATABASE_URL"]);
}

let pgInstance: Sql | null = null;
async function getPg(): Promise<Sql> {
  if (pgInstance) return pgInstance;
  const { default: postgres } = await import("postgres");
  pgInstance = postgres(process.env["DATABASE_URL"]!, {
    ssl: "require",
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  return pgInstance;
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

let memoryStore: DirectoryStore | null = null;

function isDemoSeedUserId(userId: string): boolean {
  return userId.startsWith("seed-tutor-");
}

function readStore(): DirectoryStore {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf8");
      const parsed = JSON.parse(raw) as Partial<DirectoryStore>;
      if (parsed && typeof parsed === "object" && parsed.users) {
        const users: Record<string, DirectoryUser> = {};
        const taken = new Set<string>();
        let strippedSeed = false;
        for (const [k, u] of Object.entries(parsed.users)) {
          const uid = u.userId || k;
          if (isDemoSeedUserId(uid)) {
            strippedSeed = true;
            continue;
          }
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
        if (strippedSeed) {
          writeStore(memoryStore);
        }
        return memoryStore;
      }
    }
  } catch (err) {
    console.warn("[DirectoryServer] Failed to read directory file, starting clean:", err);
  }
  memoryStore = {
    users: {},
    audit: [],
  };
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
      const keepAdminSub = isPlanLockedByAdmin(existing?.subscription);
      const nextSub = keepAdminSub
        ? effectiveSubscription(existing!.subscription)
        : input.subscription
          ? effectiveSubscription(input.subscription)
          : effectiveSubscription(existing?.subscription ?? { ...FREE_SUBSCRIPTION });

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

  if (hasSupabasePostgres()) {
    try {
      const sql = await getPg();
      const normalizedEmail = input.email.trim().toLowerCase();
      const allRows = await sql<DbDirectoryRow[]>`SELECT * FROM public.directory_users`;
      const rows = allRows.map(fromDbRow);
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
      const keepAdminSub = isPlanLockedByAdmin(existing?.subscription);
      const nextSub = keepAdminSub
        ? effectiveSubscription(existing!.subscription)
        : input.subscription
          ? effectiveSubscription(input.subscription)
          : effectiveSubscription(existing?.subscription ?? { ...FREE_SUBSCRIPTION });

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
      const row = toDbRow(next);
      await sql`
        INSERT INTO public.directory_users (
          user_id, profile_id, email, full_name, subject, city,
          is_admin, banned, ban_reason, banned_at, subscription, created_at, updated_at
        ) VALUES (
          ${row.user_id}, ${row.profile_id}, ${row.email}, ${row.full_name}, ${row.subject}, ${row.city},
          ${row.is_admin}, ${row.banned}, ${row.ban_reason}, ${row.banned_at},
          ${sql.json(row.subscription)}, ${row.created_at}, ${row.updated_at}
        )
        ON CONFLICT (user_id) DO UPDATE SET
          profile_id = EXCLUDED.profile_id,
          email = EXCLUDED.email,
          full_name = EXCLUDED.full_name,
          subject = EXCLUDED.subject,
          city = EXCLUDED.city,
          is_admin = EXCLUDED.is_admin,
          banned = EXCLUDED.banned,
          ban_reason = EXCLUDED.ban_reason,
          banned_at = EXCLUDED.banned_at,
          subscription = EXCLUDED.subscription,
          updated_at = EXCLUDED.updated_at
      `;
      return next;
    } catch (err) {
      console.warn("[DirectoryServer] Postgres sync fallback:", err);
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

  const keepAdminSub = isPlanLockedByAdmin(existing?.subscription);
  const nextSub = keepAdminSub
    ? effectiveSubscription(existing!.subscription)
    : input.subscription
      ? effectiveSubscription(input.subscription)
      : effectiveSubscription(existing?.subscription ?? { ...FREE_SUBSCRIPTION });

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

  if (hasSupabasePostgres()) {
    try {
      const sql = await getPg();
      const lower = (email ?? "").trim().toLowerCase();
      const rows = userId
        ? await sql<DbDirectoryRow[]>`
            SELECT * FROM public.directory_users WHERE user_id = ${userId} LIMIT 1
          `
        : [];
      let row = rows[0] ?? null;
      if (!row && lower) {
        const byEmail = await sql<DbDirectoryRow[]>`
          SELECT * FROM public.directory_users WHERE lower(email) = ${lower} LIMIT 1
        `;
        row = byEmail[0] ?? null;
      }
      if (row) return fromDbRow(row);
      return null;
    } catch (err) {
      console.warn("[DirectoryServer] Postgres read fallback:", err);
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
      const [usersRes, authRes, profilesRes, auditRes] = await Promise.all([
        db
          .from("directory_users" as never)
          .select("*")
          .order("updated_at", { ascending: false }),
        db.auth.admin.listUsers({ page: 1, perPage: 200 }),
        db.from("profiles").select("id, profile, updated_at"),
        db
          .from("admin_audit_log" as never)
          .select("*")
          .order("at", { ascending: false })
          .limit(50),
      ]);

      const rawDirUsers = ((usersRes.data as unknown as DbDirectoryRow[] | null) ?? [])
        .filter((row) => !isDemoSeedUserId(row.user_id))
        .map(fromDbRow);

      const byUserId = new Map<string, DirectoryUser>();
      const byEmail = new Map<string, DirectoryUser>();
      const takenIds = new Set<string>();
      for (const u of rawDirUsers) {
        byUserId.set(u.userId, u);
        byEmail.set(u.email.toLowerCase(), u);
        if (isSixDigitProfileId(u.profileId)) takenIds.add(u.profileId);
      }

      const profileById = new Map<
        string,
        {
          fullName?: string;
          subject?: string;
          city?: string;
          profileId?: string;
          updatedAt?: string;
        }
      >();
      for (const pRow of profilesRes.data ?? []) {
        const prof =
          pRow.profile && typeof pRow.profile === "object" && !Array.isArray(pRow.profile)
            ? (pRow.profile as Record<string, unknown>)
            : {};
        profileById.set(pRow.id, {
          fullName: typeof prof.fullName === "string" ? prof.fullName : "",
          subject: typeof prof.subject === "string" ? prof.subject : "",
          city: typeof prof.city === "string" ? prof.city : "",
          profileId: typeof prof.profileId === "string" ? prof.profileId : "",
          updatedAt: pRow.updated_at,
        });
      }

      const toUpsert: DbDirectoryRow[] = [];
      const nowIso = new Date().toISOString();
      for (const authUser of authRes.data?.users ?? []) {
        const email = (authUser.email ?? "").trim().toLowerCase();
        if (!email) continue;
        const existing = byUserId.get(authUser.id) ?? byEmail.get(email);
        const prof = profileById.get(authUser.id);
        if (existing) {
          const patched: DirectoryUser = {
            ...existing,
            fullName: existing.fullName || prof?.fullName || "",
            subject: existing.subject || prof?.subject || "",
            city: existing.city || prof?.city || "",
          };
          if (
            patched.fullName !== existing.fullName ||
            patched.subject !== existing.subject ||
            patched.city !== existing.city
          ) {
            byUserId.set(existing.userId, patched);
            byEmail.set(email, patched);
            toUpsert.push(toDbRow(patched));
          }
          continue;
        }
        const preferredId = prof?.profileId;
        const profileId =
          isSixDigitProfileId(preferredId) && !takenIds.has(preferredId!)
            ? preferredId!
            : ensureUniqueProfileId(authUser.id, takenIds);
        takenIds.add(profileId);
        const createdUser: DirectoryUser = {
          userId: authUser.id,
          profileId,
          email,
          fullName: prof?.fullName ?? "",
          subject: prof?.subject ?? "",
          city: prof?.city ?? "",
          isAdmin: isAdminEmail(email),
          banned: false,
          banReason: "",
          bannedAt: null,
          subscription: { ...FREE_SUBSCRIPTION },
          createdAt: authUser.created_at ?? nowIso,
          updatedAt: prof?.updatedAt ?? authUser.last_sign_in_at ?? authUser.created_at ?? nowIso,
        };
        byUserId.set(createdUser.userId, createdUser);
        byEmail.set(email, createdUser);
        toUpsert.push(toDbRow(createdUser));
      }

      if (toUpsert.length > 0) {
        await db.from("directory_users" as never).upsert(toUpsert as never);
      }

      const users = Array.from(byUserId.values()).sort((a, b) =>
        a.updatedAt < b.updatedAt ? 1 : -1,
      );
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

  if (hasSupabasePostgres()) {
    try {
      const sql = await getPg();
      const [dirRows, authRows, profRows, auditRows] = await Promise.all([
        sql<DbDirectoryRow[]>`SELECT * FROM public.directory_users ORDER BY updated_at DESC`,
        sql<
          {
            id: string;
            email: string | null;
            created_at: string | null;
            last_sign_in_at: string | null;
          }[]
        >`
          SELECT id::text AS id, email, created_at::text AS created_at, last_sign_in_at::text AS last_sign_in_at
          FROM auth.users ORDER BY created_at DESC LIMIT 200
        `,
        sql<{ id: string; profile: Record<string, unknown> | null; updated_at: string | null }[]>`
          SELECT id::text AS id, profile, updated_at::text AS updated_at FROM public.profiles
        `,
        sql<DbAuditRow[]>`SELECT * FROM public.admin_audit_log ORDER BY at DESC LIMIT 50`,
      ]);

      const rawDirUsers = dirRows.filter((row) => !isDemoSeedUserId(row.user_id)).map(fromDbRow);

      const byUserId = new Map<string, DirectoryUser>();
      const byEmail = new Map<string, DirectoryUser>();
      const takenIds = new Set<string>();
      for (const u of rawDirUsers) {
        byUserId.set(u.userId, u);
        byEmail.set(u.email.toLowerCase(), u);
        if (isSixDigitProfileId(u.profileId)) takenIds.add(u.profileId);
      }

      const profileById = new Map<
        string,
        {
          fullName?: string;
          subject?: string;
          city?: string;
          profileId?: string;
          updatedAt?: string;
        }
      >();
      for (const pRow of profRows) {
        const prof =
          pRow.profile && typeof pRow.profile === "object" && !Array.isArray(pRow.profile)
            ? pRow.profile
            : {};
        profileById.set(pRow.id, {
          fullName: typeof prof.fullName === "string" ? prof.fullName : "",
          subject: typeof prof.subject === "string" ? prof.subject : "",
          city: typeof prof.city === "string" ? prof.city : "",
          profileId: typeof prof.profileId === "string" ? prof.profileId : "",
          updatedAt: pRow.updated_at ?? undefined,
        });
      }

      const toUpsert: DbDirectoryRow[] = [];
      const nowIso = new Date().toISOString();
      for (const authUser of authRows) {
        const email = (authUser.email ?? "").trim().toLowerCase();
        if (!email) continue;
        const existing = byUserId.get(authUser.id) ?? byEmail.get(email);
        const prof = profileById.get(authUser.id);
        if (existing) {
          const patched: DirectoryUser = {
            ...existing,
            fullName: existing.fullName || prof?.fullName || "",
            subject: existing.subject || prof?.subject || "",
            city: existing.city || prof?.city || "",
          };
          if (
            patched.fullName !== existing.fullName ||
            patched.subject !== existing.subject ||
            patched.city !== existing.city
          ) {
            byUserId.set(existing.userId, patched);
            byEmail.set(email, patched);
            toUpsert.push(toDbRow(patched));
          }
          continue;
        }
        const preferredId = prof?.profileId;
        const profileId =
          isSixDigitProfileId(preferredId) && !takenIds.has(preferredId!)
            ? preferredId!
            : ensureUniqueProfileId(authUser.id, takenIds);
        takenIds.add(profileId);
        const createdUser: DirectoryUser = {
          userId: authUser.id,
          profileId,
          email,
          fullName: prof?.fullName ?? "",
          subject: prof?.subject ?? "",
          city: prof?.city ?? "",
          isAdmin: isAdminEmail(email),
          banned: false,
          banReason: "",
          bannedAt: null,
          subscription: { ...FREE_SUBSCRIPTION },
          createdAt: authUser.created_at ?? nowIso,
          updatedAt: prof?.updatedAt ?? authUser.last_sign_in_at ?? authUser.created_at ?? nowIso,
        };
        byUserId.set(createdUser.userId, createdUser);
        byEmail.set(email, createdUser);
        toUpsert.push(toDbRow(createdUser));
      }

      for (const row of toUpsert) {
        await sql`
          INSERT INTO public.directory_users (
            user_id, profile_id, email, full_name, subject, city,
            is_admin, banned, ban_reason, banned_at, subscription, created_at, updated_at
          ) VALUES (
            ${row.user_id}, ${row.profile_id}, ${row.email}, ${row.full_name}, ${row.subject}, ${row.city},
            ${row.is_admin}, ${row.banned}, ${row.ban_reason}, ${row.banned_at},
            ${sql.json(row.subscription)}, ${row.created_at}, ${row.updated_at}
          )
          ON CONFLICT (user_id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            subject = EXCLUDED.subject,
            city = EXCLUDED.city,
            updated_at = EXCLUDED.updated_at
        `;
      }

      const users = Array.from(byUserId.values()).sort((a, b) =>
        a.updatedAt < b.updatedAt ? 1 : -1,
      );
      const audit = auditRows.map((a) => ({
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
      console.warn("[DirectoryServer] Postgres admin list fallback:", err);
    }
  }

  const store = readStore();
  const users = Object.values(store.users)
    .filter((u) => !isDemoSeedUserId(u.userId))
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

  if (hasSupabasePostgres()) {
    try {
      const sql = await getPg();
      const allRows = await sql<DbDirectoryRow[]>`SELECT * FROM public.directory_users`;
      const users = allRows.map(fromDbRow);
      const norm = normalizeProfileId(params.targetIdentifier);
      const lower = params.targetIdentifier.trim().toLowerCase();
      const target = users.find(
        (u) =>
          u.userId === params.targetIdentifier ||
          u.profileId === norm ||
          u.email.toLowerCase() === lower,
      );
      if (!target) {
        throw new Error("User not found");
      }
      const result = applyPlanGrant(target, {
        plan: params.plan,
        durationDays: params.durationDays,
        actorEmail: params.actorEmail,
      });
      const row = toDbRow(result.user);
      await sql`
        INSERT INTO public.directory_users (
          user_id, profile_id, email, full_name, subject, city,
          is_admin, banned, ban_reason, banned_at, subscription, created_at, updated_at
        ) VALUES (
          ${row.user_id}, ${row.profile_id}, ${row.email}, ${row.full_name}, ${row.subject}, ${row.city},
          ${row.is_admin}, ${row.banned}, ${row.ban_reason}, ${row.banned_at},
          ${sql.json(row.subscription)}, ${row.created_at}, ${row.updated_at}
        )
        ON CONFLICT (user_id) DO UPDATE SET
          subscription = EXCLUDED.subscription,
          updated_at = EXCLUDED.updated_at
      `;
      await sql`
        INSERT INTO public.admin_audit_log (
          id, at, actor_email, target_profile_id, target_email, action, detail
        ) VALUES (
          ${result.audit.id}, ${result.audit.at}, ${result.audit.actorEmail},
          ${result.audit.targetProfileId}, ${result.audit.targetEmail},
          ${result.audit.action}, ${result.audit.detail}
        )
      `;
      return result;
    } catch (err) {
      if (err instanceof Error && err.message === "User not found") throw err;
      console.warn("[DirectoryServer] Postgres grant fallback:", err);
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

  if (hasSupabasePostgres()) {
    try {
      const sql = await getPg();
      const allRows = await sql<DbDirectoryRow[]>`SELECT * FROM public.directory_users`;
      const users = allRows.map(fromDbRow);
      const norm = normalizeProfileId(params.targetIdentifier);
      const lower = params.targetIdentifier.trim().toLowerCase();
      const target = users.find(
        (u) =>
          u.userId === params.targetIdentifier ||
          u.profileId === norm ||
          u.email.toLowerCase() === lower,
      );
      if (!target) {
        throw new Error("User not found");
      }
      const result = applyBanState(target, {
        banned: params.banned,
        reason: params.reason,
        actorEmail: params.actorEmail,
      });
      const row = toDbRow(result.user);
      await sql`
        INSERT INTO public.directory_users (
          user_id, profile_id, email, full_name, subject, city,
          is_admin, banned, ban_reason, banned_at, subscription, created_at, updated_at
        ) VALUES (
          ${row.user_id}, ${row.profile_id}, ${row.email}, ${row.full_name}, ${row.subject}, ${row.city},
          ${row.is_admin}, ${row.banned}, ${row.ban_reason}, ${row.banned_at},
          ${sql.json(row.subscription)}, ${row.created_at}, ${row.updated_at}
        )
        ON CONFLICT (user_id) DO UPDATE SET
          banned = EXCLUDED.banned,
          ban_reason = EXCLUDED.ban_reason,
          banned_at = EXCLUDED.banned_at,
          updated_at = EXCLUDED.updated_at
      `;
      await sql`
        INSERT INTO public.admin_audit_log (
          id, at, actor_email, target_profile_id, target_email, action, detail
        ) VALUES (
          ${result.audit.id}, ${result.audit.at}, ${result.audit.actorEmail},
          ${result.audit.targetProfileId}, ${result.audit.targetEmail},
          ${result.audit.action}, ${result.audit.detail}
        )
      `;
      return result;
    } catch (err) {
      if (err instanceof Error && err.message === "User not found") throw err;
      console.warn("[DirectoryServer] Postgres ban fallback:", err);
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

export async function applyBillingSubscriptionUpdate(params: {
  userId?: string;
  email?: string;
  subscription: SubscriptionInfo;
}): Promise<{ updated: boolean; user?: DirectoryUser }> {
  const cleanId = (params.userId ?? "").trim();
  const cleanEmail = (params.email ?? "").trim().toLowerCase();
  const nextSub = effectiveSubscription({
    ...params.subscription,
    demo: false,
    grantedByAdmin: false,
  });

  if (hasSupabaseServiceDb()) {
    try {
      const db = await getAdminDb();
      let row: DbDirectoryRow | null = null;
      if (cleanId) {
        const res = await db
          .from("directory_users" as never)
          .select("*")
          .eq("user_id", cleanId)
          .maybeSingle();
        row = res.data as unknown as DbDirectoryRow | null;
      }
      if (!row && cleanEmail) {
        const res = await db
          .from("directory_users" as never)
          .select("*")
          .eq("email", cleanEmail)
          .maybeSingle();
        row = res.data as unknown as DbDirectoryRow | null;
      }
      if (!row && !cleanId) {
        return { updated: false };
      }
      const now = new Date().toISOString();
      const targetUserId = row?.user_id ?? cleanId;
      const targetEmail = row?.email ?? cleanEmail;
      if (!targetUserId || !targetEmail) {
        return { updated: false };
      }
      const nextUser: DirectoryUser = row
        ? { ...fromDbRow(row), subscription: nextSub, updatedAt: now }
        : {
            userId: targetUserId,
            profileId: ensureUniqueProfileId(targetUserId, []),
            email: targetEmail,
            fullName: "",
            subject: "",
            city: "",
            isAdmin: isAdminEmail(targetEmail),
            banned: false,
            banReason: "",
            bannedAt: null,
            subscription: nextSub,
            createdAt: now,
            updatedAt: now,
          };
      await db.from("directory_users" as never).upsert(toDbRow(nextUser) as never);
      return { updated: true, user: nextUser };
    } catch (err) {
      console.warn("[DirectoryServer] Supabase billing subscription update failed:", err);
    }
  }

  if (hasSupabasePostgres()) {
    try {
      const sql = await getPg();
      const rows = cleanId
        ? await sql<
            DbDirectoryRow[]
          >`SELECT * FROM public.directory_users WHERE user_id = ${cleanId} LIMIT 1`
        : [];
      let row = rows[0] ?? null;
      if (!row && cleanEmail) {
        const byEmail = await sql<DbDirectoryRow[]>`
          SELECT * FROM public.directory_users WHERE lower(email) = ${cleanEmail} LIMIT 1
        `;
        row = byEmail[0] ?? null;
      }
      if (!row && (!cleanId || !cleanEmail)) {
        return { updated: false };
      }
      const now = new Date().toISOString();
      const nextUser: DirectoryUser = row
        ? { ...fromDbRow(row), subscription: nextSub, updatedAt: now }
        : {
            userId: cleanId,
            profileId: ensureUniqueProfileId(cleanId, []),
            email: cleanEmail,
            fullName: "",
            subject: "",
            city: "",
            isAdmin: isAdminEmail(cleanEmail),
            banned: false,
            banReason: "",
            bannedAt: null,
            subscription: nextSub,
            createdAt: now,
            updatedAt: now,
          };
      const dbRow = toDbRow(nextUser);
      await sql`
        INSERT INTO public.directory_users (
          user_id, profile_id, email, full_name, subject, city,
          is_admin, banned, ban_reason, banned_at, subscription, created_at, updated_at
        ) VALUES (
          ${dbRow.user_id}, ${dbRow.profile_id}, ${dbRow.email}, ${dbRow.full_name}, ${dbRow.subject}, ${dbRow.city},
          ${dbRow.is_admin}, ${dbRow.banned}, ${dbRow.ban_reason}, ${dbRow.banned_at},
          ${sql.json(dbRow.subscription)}, ${dbRow.created_at}, ${dbRow.updated_at}
        )
        ON CONFLICT (user_id) DO UPDATE SET
          subscription = EXCLUDED.subscription,
          updated_at = EXCLUDED.updated_at
      `;
      return { updated: true, user: nextUser };
    } catch (err) {
      console.warn("[DirectoryServer] Postgres billing subscription update failed:", err);
    }
  }

  const store = readStore();
  const target =
    (cleanId ? store.users[cleanId] : undefined) ??
    (cleanEmail
      ? Object.values(store.users).find((u) => u.email.toLowerCase() === cleanEmail)
      : undefined);
  if (!target) {
    return { updated: false };
  }
  const updated: DirectoryUser = {
    ...target,
    subscription: nextSub,
    updatedAt: new Date().toISOString(),
  };
  store.users[target.userId] = updated;
  writeStore(store);
  return { updated: true, user: updated };
}

export async function deleteDirectoryUserAndData(params: {
  userId: string;
  email?: string | null;
}): Promise<{ ok: true }> {
  const cleanId = params.userId.trim();
  const cleanEmail = (params.email ?? "").trim().toLowerCase();

  if (hasSupabaseServiceDb()) {
    try {
      const db = await getAdminDb();
      if (cleanId) {
        await db.from("user_data").delete().eq("user_id", cleanId);
        await db.from("profiles").delete().eq("id", cleanId);
        await db
          .from("directory_users" as never)
          .delete()
          .eq("user_id", cleanId);
        const { error } = await db.auth.admin.deleteUser(cleanId);
        if (error) {
          console.warn("[DirectoryServer] auth.admin.deleteUser warning:", error.message);
        }
      } else if (cleanEmail) {
        await db
          .from("directory_users" as never)
          .delete()
          .eq("email", cleanEmail);
      }
      return { ok: true };
    } catch (err) {
      console.warn("[DirectoryServer] Supabase delete user fallback:", err);
    }
  }

  if (hasSupabasePostgres()) {
    try {
      const sql = await getPg();
      await sql.begin(async (tx) => {
        if (cleanId) {
          await tx`DELETE FROM auth.refresh_tokens WHERE user_id = ${cleanId}::text`;
          await tx`DELETE FROM auth.sessions WHERE user_id = ${cleanId}::uuid`;
          await tx`DELETE FROM public.user_data WHERE user_id = ${cleanId}::uuid`;
          await tx`DELETE FROM public.profiles WHERE id = ${cleanId}::uuid`;
          await tx`DELETE FROM public.directory_users WHERE user_id = ${cleanId}`;
          await tx`DELETE FROM auth.identities WHERE user_id = ${cleanId}::uuid`;
          await tx`DELETE FROM auth.users WHERE id = ${cleanId}::uuid`;
        }
        if (cleanEmail) {
          await tx`DELETE FROM public.directory_users WHERE lower(email) = ${cleanEmail}`;
          await tx`DELETE FROM public.admin_audit_log WHERE lower(target_email) = ${cleanEmail}`;
        }
      });
      return { ok: true };
    } catch (err) {
      console.warn("[DirectoryServer] Postgres delete user fallback:", err);
    }
  }

  if (cleanId) {
    try {
      const { removeLocalPortalsForUser } = await import("./student-portal.server");
      removeLocalPortalsForUser(cleanId);
    } catch {
      /* ignore local portal cache cleanup errors */
    }
  }

  const store = readStore();
  let changed = false;
  for (const [key, user] of Object.entries(store.users)) {
    if (
      (cleanId && (key === cleanId || user.userId === cleanId)) ||
      (cleanEmail && user.email.toLowerCase() === cleanEmail)
    ) {
      delete store.users[key];
      changed = true;
    }
  }
  if (changed) {
    writeStore(store);
  }
  return { ok: true };
}
