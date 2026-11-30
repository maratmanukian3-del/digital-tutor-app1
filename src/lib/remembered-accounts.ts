const KNOWN_EMAILS_KEY = "digital-tutor.known-emails";
const LAST_EMAIL_KEY = "digital-tutor.last-email";
const MAX_REMEMBERED = 5;

export function addEmailToList(list: readonly string[], email: string): string[] {
  const clean = email.trim().toLowerCase();
  if (!clean) return [...list];
  const next = [clean, ...list.filter((item) => item.trim().toLowerCase() !== clean)];
  return next.slice(0, MAX_REMEMBERED);
}

export function removeEmailFromList(list: readonly string[], email: string): string[] {
  const clean = email.trim().toLowerCase();
  return list.filter((item) => item.trim().toLowerCase() !== clean);
}

export function getRememberedEmails(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KNOWN_EMAILS_KEY);
    if (!raw) {
      const last = window.localStorage.getItem(LAST_EMAIL_KEY)?.trim().toLowerCase();
      return last ? [last] : [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((x): x is string => typeof x === "string" && x.includes("@"))
      .map((x) => x.trim().toLowerCase())
      .slice(0, MAX_REMEMBERED);
  } catch {
    return [];
  }
}

export function getLastRememberedEmail(): string {
  if (typeof window === "undefined") return "";
  try {
    const last = window.localStorage.getItem(LAST_EMAIL_KEY)?.trim().toLowerCase() ?? "";
    if (last) return last;
    return getRememberedEmails()[0] ?? "";
  } catch {
    return "";
  }
}

export function recordRememberedEmail(email: string): void {
  if (typeof window === "undefined") return;
  const clean = email.trim().toLowerCase();
  if (!clean || !clean.includes("@")) return;
  try {
    const next = addEmailToList(getRememberedEmails(), clean);
    window.localStorage.setItem(KNOWN_EMAILS_KEY, JSON.stringify(next));
    window.localStorage.setItem(LAST_EMAIL_KEY, clean);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function forgetRememberedEmail(email: string): string[] {
  if (typeof window === "undefined") return [];
  const clean = email.trim().toLowerCase();
  try {
    const next = removeEmailFromList(getRememberedEmails(), clean);
    window.localStorage.setItem(KNOWN_EMAILS_KEY, JSON.stringify(next));
    const currentLast = window.localStorage.getItem(LAST_EMAIL_KEY)?.trim().toLowerCase();
    if (currentLast === clean) {
      if (next[0]) {
        window.localStorage.setItem(LAST_EMAIL_KEY, next[0]);
      } else {
        window.localStorage.removeItem(LAST_EMAIL_KEY);
      }
    }
    return next;
  } catch {
    return [];
  }
}
