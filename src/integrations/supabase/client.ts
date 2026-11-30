import { createClient, type AuthChangeEvent, type Session, type User } from "@supabase/supabase-js";
import type { Database, Json } from "./types";

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

// The public URL can be reachable only from the browser, so server requests go to the runtime URL of the same backend.
function serverSupabaseUrl(publicUrl: string, supabaseKey: string): string | undefined {
  if (typeof window !== "undefined" || typeof process === "undefined") return undefined;
  const serverUrl = process.env["SUPABASE_URL"]?.replace(/\/+$/, "");
  if (
    !serverUrl ||
    serverUrl === publicUrl ||
    process.env["SUPABASE_PUBLISHABLE_KEY"] !== supabaseKey
  )
    return undefined;
  return serverUrl;
}

function createSupabaseFetch(supabaseUrl: string, supabaseKey: string): typeof fetch {
  const publicUrl = supabaseUrl.replace(/\/+$/, "");
  const serverUrl = serverSupabaseUrl(publicUrl, supabaseKey);
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (
      isNewSupabaseApiKey(supabaseKey) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }

    headers.set("apikey", supabaseKey);
    if (serverUrl) {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith(`${publicUrl}/`)) {
        const target = serverUrl + url.slice(publicUrl.length);
        const request =
          typeof input === "string" || input instanceof URL ? target : new Request(target, input);
        return fetch(request, { ...init, headers });
      }
    }
    return fetch(input, { ...init, headers });
  };
}

// MOCKED — localStorage/in-memory Supabase fallback when Supabase env vars are not set.
export function createMockSupabaseClient(): ReturnType<typeof createClient<Database>> {
  const SESSION_KEY = "digital-tutor.mock-session";
  const ACCOUNTS_KEY = "digital-tutor.mock-accounts";
  const DB_KEY = "digital-tutor.mock-db";
  const memoryStore = new Map<string, string>();

  const readStore = (key: string): string | null => {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return memoryStore.get(key) ?? null;
      }
    }
    return memoryStore.get(key) ?? null;
  };

  const writeStore = (key: string, val: string | null) => {
    if (typeof window !== "undefined" && window.localStorage) {
      try {
        if (val === null) window.localStorage.removeItem(key);
        else window.localStorage.setItem(key, val);
        return;
      } catch {
        // fallback to memoryStore
      }
    }
    if (val === null) memoryStore.delete(key);
    else memoryStore.set(key, val);
  };

  type MockAccount = { id: string; email: string; password: string };
  type MockDb = {
    profiles: Record<
      string,
      { id: string; onboarded: boolean; profile: Json; settings: Json; updated_at: string }
    >;
    user_data: Record<string, { user_id: string; key: string; value: Json; updated_at: string }>;
  };

  const getAccounts = (): Record<string, MockAccount> => {
    try {
      return JSON.parse(readStore(ACCOUNTS_KEY) || "{}") as Record<string, MockAccount>;
    } catch {
      return {};
    }
  };

  const saveAccounts = (accounts: Record<string, MockAccount>) => {
    writeStore(ACCOUNTS_KEY, JSON.stringify(accounts));
  };

  const getDb = (): MockDb => {
    try {
      const parsed = JSON.parse(readStore(DB_KEY) || "{}") as Partial<MockDb>;
      return {
        profiles: parsed.profiles ?? {},
        user_data: parsed.user_data ?? {},
      };
    } catch {
      return { profiles: {}, user_data: {} };
    }
  };

  const saveDb = (db: MockDb) => {
    writeStore(DB_KEY, JSON.stringify(db));
  };

  const getSessionSync = (): Session | null => {
    try {
      const raw = readStore(SESSION_KEY);
      return raw ? (JSON.parse(raw) as Session) : null;
    } catch {
      return null;
    }
  };

  const setSessionSync = (session: Session | null) => {
    writeStore(SESSION_KEY, session ? JSON.stringify(session) : null);
  };

  const makeUser = (id: string, email: string): User =>
    ({
      id,
      email,
      aud: "authenticated",
      role: "authenticated",
      created_at: new Date().toISOString(),
      app_metadata: {},
      user_metadata: {},
    }) as User;

  const makeSession = (user: User): Session =>
    ({
      access_token: `mock-token-${user.id}`,
      refresh_token: `mock-refresh-${user.id}`,
      expires_in: 3600 * 24 * 7,
      token_type: "bearer",
      user,
    }) as Session;

  const listeners = new Set<(event: AuthChangeEvent, session: Session | null) => void>();
  const notify = (event: AuthChangeEvent, session: Session | null) => {
    listeners.forEach((cb) => {
      try {
        cb(event, session);
      } catch (err) {
        console.error("[MockSupabase] auth listener error:", err);
      }
    });
  };

  const makeId = (email: string) => {
    const clean = email.trim().toLowerCase();
    let hash = 0;
    for (let i = 0; i < clean.length; i++) {
      hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
    }
    return `local-${hash.toString(36)}`;
  };

  const auth = {
    getUser: async () => {
      const session = getSessionSync();
      return { data: { user: session?.user ?? null }, error: null };
    },
    getSession: async () => {
      return { data: { session: getSessionSync() }, error: null };
    },
    onAuthStateChange: (cb: (event: AuthChangeEvent, session: Session | null) => void) => {
      listeners.add(cb);
      queueMicrotask(() => {
        if (listeners.has(cb)) {
          cb("INITIAL_SESSION", getSessionSync());
        }
      });
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              listeners.delete(cb);
            },
          },
        },
      };
    },
    signUp: async ({ email, password }: { email: string; password: string }) => {
      const normalized = email.trim().toLowerCase();
      const accounts = getAccounts();
      if (accounts[normalized]) {
        return {
          data: { user: null, session: null },
          error: { code: "user_already_exists", message: "User already registered" },
        };
      }

      const id = makeId(normalized);
      accounts[normalized] = { id, email: normalized, password };
      saveAccounts(accounts);

      const db = getDb();
      db.profiles[id] = {
        id,
        onboarded: false,
        profile: {},
        settings: {},
        updated_at: new Date().toISOString(),
      };
      saveDb(db);

      const user = makeUser(id, normalized);
      const session = makeSession(user);
      setSessionSync(session);
      notify("SIGNED_IN", session);
      return { data: { user, session }, error: null };
    },
    signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
      const normalized = email.trim().toLowerCase();
      const accounts = getAccounts();
      const account = accounts[normalized];

      if (!account || account.password !== password) {
        return {
          data: { user: null, session: null },
          error: { code: "invalid_credentials", message: "Invalid login credentials" },
        };
      }

      const db = getDb();
      if (!db.profiles[account.id]) {
        db.profiles[account.id] = {
          id: account.id,
          onboarded: readStore(`digital-tutor.onboarded.${account.id}`) === "true",
          profile: {},
          settings: {},
          updated_at: new Date().toISOString(),
        };
        saveDb(db);
      }

      const user = makeUser(account.id, normalized);
      const session = makeSession(user);
      setSessionSync(session);
      notify("SIGNED_IN", session);
      return { data: { user, session }, error: null };
    },
    signOut: async () => {
      setSessionSync(null);
      notify("SIGNED_OUT", null);
      return { error: null };
    },
    resend: async () => ({ data: {}, error: null }),
    resetPasswordForEmail: async () => ({ data: {}, error: null }),
    updateUser: async ({ password }: { password?: string }) => {
      const session = getSessionSync();
      if (session?.user?.email && password) {
        const accounts = getAccounts();
        const normalized = session.user.email.toLowerCase();
        if (accounts[normalized]) {
          accounts[normalized].password = password;
          saveAccounts(accounts);
        }
      }
      if (session) notify("USER_UPDATED", session);
      return { data: { user: session?.user ?? null }, error: null };
    },
  };

  const from = (table: string) => {
    const filters: Record<string, unknown> = {};
    let mode: "select" | "update" | "upsert" = "select";
    let payload: Record<string, unknown> = {};

    const execute = async () => {
      const db = getDb();
      if (table === "profiles") {
        const id = String(filters.id ?? "");
        if (mode === "select") {
          const row = db.profiles[id] ?? null;
          return { data: row, error: null };
        }
        if (mode === "update") {
          const existing = db.profiles[id] ?? {
            id,
            onboarded: false,
            profile: {},
            settings: {},
            updated_at: new Date().toISOString(),
          };
          db.profiles[id] = { ...existing, ...payload, updated_at: new Date().toISOString() };
          saveDb(db);
          return { data: db.profiles[id], error: null };
        }
        if (mode === "upsert") {
          const upsertId = String(payload.id ?? id);
          const existing = db.profiles[upsertId] ?? {
            id: upsertId,
            onboarded: false,
            profile: {},
            settings: {},
            updated_at: new Date().toISOString(),
          };
          db.profiles[upsertId] = { ...existing, ...payload, updated_at: new Date().toISOString() };
          saveDb(db);
          return { data: db.profiles[upsertId], error: null };
        }
      }

      if (table === "user_data") {
        const userId = String(filters.user_id ?? payload.user_id ?? "");
        const key = String(filters.key ?? payload.key ?? "");
        const composite = `${userId}::${key}`;
        if (mode === "select") {
          const row = db.user_data[composite] ?? null;
          return { data: row, error: null };
        }
        if (mode === "upsert") {
          db.user_data[composite] = {
            user_id: userId,
            key,
            value: (payload.value as Json) ?? null,
            updated_at: new Date().toISOString(),
          };
          saveDb(db);
          return { data: db.user_data[composite], error: null };
        }
      }

      return { data: null, error: null };
    };

    const builder = {
      select: () => {
        mode = "select";
        return builder;
      },
      update: (patch: Record<string, unknown>) => {
        mode = "update";
        payload = patch;
        return builder;
      },
      upsert: (row: Record<string, unknown>) => {
        mode = "upsert";
        payload = row;
        return execute();
      },
      eq: (col: string, val: unknown) => {
        filters[col] = val;
        if (mode === "update") {
          return execute();
        }
        return builder;
      },
      maybeSingle: () => execute(),
      single: async () => {
        const res = await execute();
        if (!res.data) {
          return { data: null, error: { code: "PGRST116", message: "No rows found" } };
        }
        return res;
      },
    };

    return builder;
  };

  return { auth, from } as unknown as ReturnType<typeof createClient<Database>>;
}

type RuntimeSupabaseConfig = { url: string; key: string };
let runtimeSupabaseConfig: RuntimeSupabaseConfig | null = null;
let _supabase: ReturnType<typeof createClient<Database>> | undefined;
let _supabaseIsCloud = false;

function readEnvSupabaseConfig(): RuntimeSupabaseConfig {
  const rawUrl =
    (typeof import.meta !== "undefined" && import.meta.env?.["VITE_SUPABASE_URL"]) ||
    (typeof process !== "undefined" && process.env?.["VITE_SUPABASE_URL"]) ||
    (typeof process !== "undefined" && process.env?.["SUPABASE_URL"]) ||
    runtimeSupabaseConfig?.url ||
    "";
  const url = rawUrl ? rawUrl.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "") : "";
  const key = (
    (typeof import.meta !== "undefined" && import.meta.env?.["VITE_SUPABASE_PUBLISHABLE_KEY"]) ||
    (typeof process !== "undefined" && process.env?.["VITE_SUPABASE_PUBLISHABLE_KEY"]) ||
    (typeof process !== "undefined" && process.env?.["SUPABASE_PUBLISHABLE_KEY"]) ||
    runtimeSupabaseConfig?.key ||
    ""
  ).trim();
  return { url, key };
}

export function configureSupabaseRuntime(
  config: Partial<RuntimeSupabaseConfig> | null | undefined,
) {
  const url =
    config?.url
      ?.replace(/\/rest\/v1\/?$/, "")
      .replace(/\/+$/, "")
      .trim() ?? "";
  const key = config?.key?.trim() ?? "";
  if (!url || !key) return;
  const changed = runtimeSupabaseConfig?.url !== url || runtimeSupabaseConfig?.key !== key;
  runtimeSupabaseConfig = { url, key };
  if (changed && !_supabaseIsCloud) {
    _supabase = undefined;
  }
}

export function isSupabaseCloudConfigured(): boolean {
  const { url, key } = readEnvSupabaseConfig();
  return Boolean(url && key);
}

function createSupabaseClient() {
  const { url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY } = readEnvSupabaseConfig();

  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    _supabaseIsCloud = false;
    console.warn("[AI Studio] Supabase env vars not configured — using local fallback client");
    return createMockSupabaseClient();
  }

  _supabaseIsCloud = true;
  return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: {
      fetch: createSupabaseFetch(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY),
    },
    auth: {
      storage: typeof window !== "undefined" ? window.localStorage : undefined,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";
export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
