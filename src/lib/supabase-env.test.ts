import test from "node:test";
import assert from "node:assert/strict";
import {
  applyServerSupabaseEnvAliases,
  normalizeSupabaseUrl,
  resolvePublicSupabaseEnv,
} from "./supabase-env";

test("normalizeSupabaseUrl strips /rest/v1, trailing slashes, and quotes", () => {
  assert.equal(
    normalizeSupabaseUrl(' "https://abc.supabase.co/rest/v1/" '),
    "https://abc.supabase.co",
  );
  assert.equal(normalizeSupabaseUrl("https://abc.supabase.co///"), "https://abc.supabase.co");
  assert.equal(normalizeSupabaseUrl(undefined), "");
});

test("resolvePublicSupabaseEnv supports VITE, SUPABASE, and Vercel NEXT_PUBLIC aliases", () => {
  assert.deepEqual(
    resolvePublicSupabaseEnv({
      NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co/",
      SUPABASE_ANON_KEY: "anon-key-123",
      SUPABASE_SERVICE_ROLE_KEY: "secret-should-never-leak",
    }),
    { url: "https://demo.supabase.co", key: "anon-key-123" },
  );

  assert.deepEqual(
    resolvePublicSupabaseEnv({
      VITE_SUPABASE_URL: "https://vite.supabase.co",
      VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_xyz",
      SUPABASE_ANON_KEY: "fallback-anon",
    }),
    { url: "https://vite.supabase.co", key: "sb_publishable_xyz" },
  );
});

test("resolvePublicSupabaseEnv never uses service role key as a public fallback", () => {
  assert.deepEqual(
    resolvePublicSupabaseEnv({
      SUPABASE_URL: "https://demo.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "sb_secret_only",
    }),
    { url: "https://demo.supabase.co", key: "" },
  );
});

test("applyServerSupabaseEnvAliases fills missing server keys without overriding explicit ones", () => {
  const env: Record<string, string | undefined> = {
    NEXT_PUBLIC_SUPABASE_URL: "https://vercel.supabase.co/",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "vercel-anon-key",
    POSTGRES_URL: "postgres://user:pass@host:5432/db",
  };
  applyServerSupabaseEnvAliases(env);
  assert.equal(env["SUPABASE_URL"], "https://vercel.supabase.co");
  assert.equal(env["SUPABASE_PUBLISHABLE_KEY"], "vercel-anon-key");
  assert.equal(env["DATABASE_URL"], "postgres://user:pass@host:5432/db");

  const explicit: Record<string, string | undefined> = {
    SUPABASE_URL: "https://explicit.supabase.co",
    NEXT_PUBLIC_SUPABASE_URL: "https://other.supabase.co",
  };
  applyServerSupabaseEnvAliases(explicit);
  assert.equal(explicit["SUPABASE_URL"], "https://explicit.supabase.co");
});
