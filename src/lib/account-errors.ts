import { resetCopy } from "./reset-copy";

export function accountError(error: unknown, language: string) {
  const copy = resetCopy(language);
  const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
  if (code === "user_already_exists" || code === "email_exists") return copy.exists;
  if (code === "weak_password") return copy.weak;
  if (code === "email_not_confirmed") return copy.verify;
  if (code === "invalid_credentials") return copy.credentials;
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit") return copy.rateLimit;
  return copy.failed;
}