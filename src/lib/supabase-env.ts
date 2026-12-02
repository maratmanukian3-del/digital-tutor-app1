export type PublicSupabaseEnv = {
  url: string;
  key: string;
};

function cleanValue(raw: string | undefined): string {
  if (!raw) return "";
  let val = raw.trim();
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

export function normalizeSupabaseUrl(raw: string | undefined): string {
  const cleaned = cleanValue(raw);
  if (!cleaned) return "";
  return cleaned.replace(/\/rest\/v1\/?$/, "").replace(/\/+$/, "");
}

/**
 * Resolves only browser-safe public Supabase URL & anon/publishable key
 * across Vite, Vercel Supabase integration, and Next-style env names.
 * Never reads SUPABASE_SERVICE_ROLE_KEY or DATABASE_URL.
 */
export function resolvePublicSupabaseEnv(
  env: Record<string, string | undefined> | undefined | null,
): PublicSupabaseEnv {
  if (!env) return { url: "", key: "" };

  const url = normalizeSupabaseUrl(
    env["VITE_SUPABASE_URL"] ||
      env["SUPABASE_URL"] ||
      env["NEXT_PUBLIC_SUPABASE_URL"] ||
      env["PUBLIC_SUPABASE_URL"],
  );

  const key = cleanValue(
    env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
      env["VITE_SUPABASE_ANON_KEY"] ||
      env["SUPABASE_PUBLISHABLE_KEY"] ||
      env["SUPABASE_ANON_KEY"] ||
      env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
      env["NEXT_PUBLIC_SUPABASE_ANON_KEY"] ||
      env["PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
      env["PUBLIC_SUPABASE_ANON_KEY"],
  );

  return { url, key };
}

/**
 * Normalizes common hosting / Vercel Supabase env aliases on the server
 * into SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY,
 * and DATABASE_URL without overwriting already configured values.
 */
export function applyServerSupabaseEnvAliases(env: Record<string, string | undefined>): void {
  if (!cleanValue(env["SUPABASE_URL"])) {
    const urlAlias = normalizeSupabaseUrl(
      env["VITE_SUPABASE_URL"] || env["NEXT_PUBLIC_SUPABASE_URL"] || env["PUBLIC_SUPABASE_URL"],
    );
    if (urlAlias) env["SUPABASE_URL"] = urlAlias;
  }

  if (!cleanValue(env["SUPABASE_PUBLISHABLE_KEY"])) {
    const keyAlias = cleanValue(
      env["VITE_SUPABASE_PUBLISHABLE_KEY"] ||
        env["VITE_SUPABASE_ANON_KEY"] ||
        env["SUPABASE_ANON_KEY"] ||
        env["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] ||
        env["NEXT_PUBLIC_SUPABASE_ANON_KEY"],
    );
    if (keyAlias) env["SUPABASE_PUBLISHABLE_KEY"] = keyAlias;
  }

  if (!cleanValue(env["SUPABASE_SERVICE_ROLE_KEY"])) {
    const serviceAlias = cleanValue(env["SUPABASE_SERVICE_KEY"] || env["SUPABASE_SECRET_KEY"]);
    if (serviceAlias) env["SUPABASE_SERVICE_ROLE_KEY"] = serviceAlias;
  }

  if (!cleanValue(env["DATABASE_URL"])) {
    const dbAlias = cleanValue(
      env["POSTGRES_URL"] ||
        env["POSTGRES_PRISMA_URL"] ||
        env["POSTGRES_URL_NON_POOLING"] ||
        env["SUPABASE_POSTGRES_URL"] ||
        env["SUPABASE_DB_URL"],
    );
    if (dbAlias) env["DATABASE_URL"] = dbAlias;
  }
}
