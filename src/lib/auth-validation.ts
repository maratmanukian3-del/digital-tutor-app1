export type AuthAction = "register" | "confirm-unconfirmed";

export type ValidationResult =
  | {
      ok: true;
      email: string;
      password: string;
    }
  | {
      ok: false;
      status: 400;
      code: "validation_failed" | "short_password" | "missing_password";
      error: string;
    };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_AUTH_PASSWORD_LENGTH = 6;
export const MAX_AUTH_PASSWORD_LENGTH = 256;

export function normalizeAuthEmail(email: unknown): string {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function isValidAuthEmail(email: string): boolean {
  return email.length > 0 && email.length <= 254 && EMAIL_RE.test(email);
}

export function validateAuthCredentials(
  action: AuthAction,
  rawEmail: unknown,
  rawPassword: unknown,
): ValidationResult {
  const email = normalizeAuthEmail(rawEmail);
  if (!isValidAuthEmail(email)) {
    return {
      ok: false,
      status: 400,
      code: "validation_failed",
      error: "Invalid email address",
    };
  }

  if (typeof rawPassword !== "string" || rawPassword.length === 0) {
    return {
      ok: false,
      status: 400,
      code: "missing_password",
      error: "Password is required",
    };
  }

  if (rawPassword.length > MAX_AUTH_PASSWORD_LENGTH) {
    return {
      ok: false,
      status: 400,
      code: "validation_failed",
      error: "Password is too long",
    };
  }

  if (action === "register" && rawPassword.length < MIN_AUTH_PASSWORD_LENGTH) {
    return {
      ok: false,
      status: 400,
      code: "short_password",
      error: `Password should be at least ${MIN_AUTH_PASSWORD_LENGTH} characters`,
    };
  }

  return {
    ok: true,
    email,
    password: rawPassword,
  };
}

export function isEmailNotConfirmedError(err: unknown): boolean {
  if (!err) return false;
  const obj = typeof err === "object" ? (err as Record<string, unknown>) : null;
  const code = obj && typeof obj.code === "string" ? obj.code.toLowerCase() : "";
  const message = (
    obj && typeof obj.message === "string" ? obj.message : String(err)
  ).toLowerCase();
  return (
    code === "email_not_confirmed" ||
    message.includes("email not confirmed") ||
    message.includes("email_not_confirmed")
  );
}
