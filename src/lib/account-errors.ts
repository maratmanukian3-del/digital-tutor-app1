import { resetCopy } from "./reset-copy";

export function accountError(error: unknown, language: string) {
  const copy = resetCopy(language);
  if (!error) return copy.failed;

  const errObj = typeof error === "object" ? (error as Record<string, unknown>) : null;
  const code = errObj && typeof errObj.code === "string" ? errObj.code.toLowerCase() : "";
  const rawMessage = (errObj && typeof errObj.message === "string" ? errObj.message : String(error)).trim();
  const message = rawMessage.toLowerCase();

  // Network / fetch / connectivity error
  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network error") ||
    message.includes("enotfound") ||
    message.includes("econnrefused")
  ) {
    if (language === "uk") return "Немає зв'язку з сервером (перевірте інтернет або конфігурацію в .env).";
    if (language === "en") return "Cannot connect to server (check your internet or .env settings).";
    return "Нет связи с сервером базы данных (проверьте интернет или настройки в .env).";
  }

  // Email already registered
  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    message.includes("already registered") ||
    message.includes("already exists") ||
    message.includes("user with this email")
  ) {
    return copy.exists;
  }

  // Weak password
  if (
    code === "weak_password" ||
    message.includes("weak_password") ||
    message.includes("too weak") ||
    message.includes("pwned") ||
    message.includes("compromised")
  ) {
    return copy.weak;
  }

  // Short password
  if (
    code === "short_password" ||
    message.includes("at least 6 characters") ||
    message.includes("minimum 6 characters") ||
    message.includes("password should be at least")
  ) {
    if (language === "uk") return "Пароль має містити щонайменше 6 символів.";
    if (language === "en") return "Password must be at least 6 characters.";
    return "Пароль должен содержать минимум 6 символов.";
  }

  // Email not confirmed
  if (
    code === "email_not_confirmed" ||
    message.includes("email not confirmed") ||
    message.includes("email_not_confirmed") ||
    message.includes("not confirmed")
  ) {
    return copy.verify;
  }

  // Invalid login credentials / wrong email or password
  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials") ||
    message.includes("invalid credentials") ||
    message.includes("invalid username or password")
  ) {
    return copy.credentials;
  }

  // Rate limit
  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    message.includes("rate limit") ||
    message.includes("too many requests")
  ) {
    return copy.rateLimit;
  }

  // Invalid email format
  if (
    code === "validation_failed" ||
    message.includes("invalid email") ||
    message.includes("validate email") ||
    message.includes("email address is invalid")
  ) {
    if (language === "uk") return "Некоректний формат email. Перевірте адресу.";
    if (language === "en") return "Invalid email address. Please check the address.";
    return "Некорректный формат email. Проверьте правильность адреса.";
  }

  // Missing password
  if (message.includes("requires a valid password") || message.includes("password is required")) {
    if (language === "uk") return "Введіть пароль для реєстрації.";
    if (language === "en") return "Please enter a valid password.";
    return "Введите пароль для регистрации.";
  }

  // If a descriptive message exists and doesn't look like an internal stack trace
  if (rawMessage && !rawMessage.startsWith("{") && !rawMessage.includes("at ") && rawMessage.length < 150) {
    return rawMessage;
  }

  return copy.failed;
}
