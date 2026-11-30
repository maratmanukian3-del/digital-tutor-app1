import { resetCopy } from "./reset-copy";

const errLocales: Record<
  string,
  { network: string; shortPw: string; invalidEmail: string; missingPw: string }
> = {
  ru: {
    network: "Нет связи с сервером базы данных (проверьте интернет или настройки в .env).",
    shortPw: "Пароль должен содержать минимум 6 символов.",
    invalidEmail: "Некорректный формат email. Проверьте правильность адреса.",
    missingPw: "Введите пароль для регистрации.",
  },
  uk: {
    network: "Немає зв'язку з сервером (перевірте інтернет або конфігурацію в .env).",
    shortPw: "Пароль має містити щонайменше 6 символів.",
    invalidEmail: "Некоректний формат email. Перевірте адресу.",
    missingPw: "Введіть пароль для реєстрації.",
  },
  en: {
    network: "Cannot connect to server (check your internet or .env settings).",
    shortPw: "Password must be at least 6 characters.",
    invalidEmail: "Invalid email address. Please check the address.",
    missingPw: "Please enter a valid password.",
  },
  zh: {
    network: "无法连接到服务器（请检查网络或配置）。",
    shortPw: "密码至少需要 6 个字符。",
    invalidEmail: "邮箱格式无效，请检查地址。",
    missingPw: "请输入注册密码。",
  },
  fr: {
    network: "Impossible de joindre le serveur (vérifiez votre connexion).",
    shortPw: "Le mot de passe doit contenir au moins 6 caractères.",
    invalidEmail: "Adresse e-mail invalide. Vérifiez-la.",
    missingPw: "Veuillez saisir un mot de passe.",
  },
  es: {
    network: "No se puede conectar al servidor (comprueba tu conexión).",
    shortPw: "La contraseña debe tener al menos 6 caracteres.",
    invalidEmail: "Formato de correo no válido. Revisa la dirección.",
    missingPw: "Introduce una contraseña para registrarte.",
  },
  de: {
    network: "Keine Verbindung zum Server (prüfe Internetverbindung).",
    shortPw: "Das Passwort muss mindestens 6 Zeichen lang sein.",
    invalidEmail: "Ungültige E-Mail-Adresse. Bitte überprüfen.",
    missingPw: "Bitte ein gültiges Passwort eingeben.",
  },
};

export function accountError(error: unknown, language: string) {
  const copy = resetCopy(language);
  const loc = errLocales[language] ?? errLocales.en;
  if (!error) return copy.failed;

  const errObj = typeof error === "object" ? (error as Record<string, unknown>) : null;
  const code = errObj && typeof errObj.code === "string" ? errObj.code.toLowerCase() : "";
  const rawMessage = (
    errObj && typeof errObj.message === "string" ? errObj.message : String(error)
  ).trim();
  const message = rawMessage.toLowerCase();

  // Network / fetch / connectivity error
  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network error") ||
    message.includes("enotfound") ||
    message.includes("econnrefused")
  ) {
    return loc.network;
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
    return loc.shortPw;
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

  // Email rate limit
  if (code === "over_email_send_rate_limit" || message.includes("email rate limit")) {
    return copy.emailRateLimit;
  }

  // Request rate limit
  if (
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
    return loc.invalidEmail;
  }

  // Missing password
  if (message.includes("requires a valid password") || message.includes("password is required")) {
    return loc.missingPw;
  }

  // If a descriptive message exists and doesn't look like an internal stack trace
  if (
    rawMessage &&
    !rawMessage.startsWith("{") &&
    !rawMessage.includes("at ") &&
    rawMessage.length < 150
  ) {
    return rawMessage;
  }

  return copy.failed;
}
