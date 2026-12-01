import "./env.server";
import crypto from "node:crypto";
import type { Sql } from "postgres";
import { validateAuthCredentials } from "./auth-validation";

const ZERO_INSTANCE_ID = "00000000-0000-0000-0000-000000000000";

function hasServiceRole(): boolean {
  return Boolean(process.env["SUPABASE_URL"] && process.env["SUPABASE_SERVICE_ROLE_KEY"]);
}

function hasDatabaseUrl(): boolean {
  return Boolean(process.env["DATABASE_URL"]);
}

let authPg: Sql | null = null;
async function getAuthPg(): Promise<Sql> {
  if (authPg) return authPg;
  const { default: postgres } = await import("postgres");
  authPg = postgres(process.env["DATABASE_URL"]!, {
    ssl: "require",
    max: 3,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  return authPg;
}

export type AuthEndpointResponse = {
  status: number;
  body:
    | { ok: true; mode: "instant"; confirmed: true }
    | { ok: true; confirmed: true }
    | { ok: false; fallback: true }
    | { ok: false; code: string; error: string };
};

export async function registerConfirmedUser(
  rawEmail: unknown,
  rawPassword: unknown,
): Promise<AuthEndpointResponse> {
  const checked = validateAuthCredentials("register", rawEmail, rawPassword);
  if (!checked.ok) {
    return {
      status: checked.status,
      body: { ok: false, code: checked.code, error: checked.error },
    };
  }

  const { email, password } = checked;

  if (hasServiceRole()) {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (!error) {
        return { status: 200, body: { ok: true, mode: "instant", confirmed: true } };
      }
      const msg = (error.message || "").toLowerCase();
      const code = (
        "code" in error && typeof error.code === "string" ? error.code : ""
      ).toLowerCase();
      if (
        code === "email_exists" ||
        code === "user_already_exists" ||
        msg.includes("already registered") ||
        msg.includes("already exists")
      ) {
        return {
          status: 409,
          body: { ok: false, code: "user_already_exists", error: "User already registered" },
        };
      }
    } catch (err) {
      console.warn("[AuthServer] Admin createUser fallback:", err);
    }
  }

  if (hasDatabaseUrl()) {
    try {
      const sql = await getAuthPg();
      const result = await sql.begin(async (tx) => {
        const existing = await tx<{ id: string }[]>`
          SELECT id::text AS id
          FROM auth.users
          WHERE lower(email) = ${email} AND deleted_at IS NULL
          LIMIT 1
        `;
        if (existing.length > 0) {
          return "exists" as const;
        }

        const userId = crypto.randomUUID();
        const userMeta = {
          sub: userId,
          email,
          email_verified: true,
          phone_verified: false,
        };
        const appMeta = {
          provider: "email",
          providers: ["email"],
        };

        await tx`
          INSERT INTO auth.users (
            instance_id,
            id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            confirmation_token,
            recovery_token,
            email_change_token_new,
            email_change,
            email_change_token_current,
            phone_change,
            phone_change_token,
            reauthentication_token,
            email_change_confirm_status,
            raw_app_meta_data,
            raw_user_meta_data,
            is_sso_user,
            is_anonymous,
            created_at,
            updated_at
          ) VALUES (
            ${ZERO_INSTANCE_ID},
            ${userId}::uuid,
            'authenticated',
            'authenticated',
            ${email},
            extensions.crypt(${password}, extensions.gen_salt('bf', 10)),
            now(),
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            '',
            0,
            ${sql.json(appMeta)},
            ${sql.json(userMeta)},
            false,
            false,
            now(),
            now()
          )
        `;

        await tx`
          INSERT INTO auth.identities (
            provider_id,
            user_id,
            identity_data,
            provider,
            created_at,
            updated_at
          ) VALUES (
            ${userId},
            ${userId}::uuid,
            ${sql.json(userMeta)},
            'email',
            now(),
            now()
          )
        `;

        return "created" as const;
      });

      if (result === "exists") {
        return {
          status: 409,
          body: { ok: false, code: "user_already_exists", error: "User already registered" },
        };
      }

      return { status: 200, body: { ok: true, mode: "instant", confirmed: true } };
    } catch (err) {
      const pgCode =
        err && typeof err === "object" && "code" in err
          ? String((err as { code: unknown }).code)
          : "";
      if (pgCode === "23505") {
        return {
          status: 409,
          body: { ok: false, code: "user_already_exists", error: "User already registered" },
        };
      }
      console.warn("[AuthServer] Postgres instant register fallback:", err);
    }
  }

  return { status: 200, body: { ok: false, fallback: true } };
}

export async function confirmUnconfirmedWithPassword(
  rawEmail: unknown,
  rawPassword: unknown,
): Promise<AuthEndpointResponse> {
  const checked = validateAuthCredentials("confirm-unconfirmed", rawEmail, rawPassword);
  if (!checked.ok) {
    return {
      status: checked.status,
      body: { ok: false, code: checked.code, error: checked.error },
    };
  }

  if (!hasDatabaseUrl()) {
    return { status: 200, body: { ok: false, fallback: true } };
  }

  const { email, password } = checked;

  try {
    const sql = await getAuthPg();
    const rows = await sql<
      { id: string; already_confirmed: boolean; password_ok: boolean | null }[]
    >`
      SELECT
        id::text AS id,
        (email_confirmed_at IS NOT NULL) AS already_confirmed,
        (
          encrypted_password IS NOT NULL
          AND encrypted_password = extensions.crypt(${password}, encrypted_password)
        ) AS password_ok
      FROM auth.users
      WHERE lower(email) = ${email} AND deleted_at IS NULL
      LIMIT 1
    `;

    const row = rows[0];
    if (!row || row.password_ok !== true) {
      return {
        status: 401,
        body: { ok: false, code: "invalid_credentials", error: "Invalid login credentials" },
      };
    }

    if (!row.already_confirmed) {
      await sql.begin(async (tx) => {
        await tx`
          UPDATE auth.users
          SET
            email_confirmed_at = now(),
            updated_at = now(),
            raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"email_verified":true}'::jsonb
          WHERE id = ${row.id}::uuid AND email_confirmed_at IS NULL
        `;
        await tx`
          UPDATE auth.identities
          SET
            identity_data = coalesce(identity_data, '{}'::jsonb) || '{"email_verified":true}'::jsonb,
            updated_at = now()
          WHERE user_id = ${row.id}::uuid
        `;
      });
    }

    return { status: 200, body: { ok: true, confirmed: true } };
  } catch (err) {
    console.warn("[AuthServer] Postgres password-verified confirmation failed:", err);
    return { status: 200, body: { ok: false, fallback: true } };
  }
}
