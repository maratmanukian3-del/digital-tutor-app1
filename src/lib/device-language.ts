import type { Language } from "./app-settings";

const SUPPORTED: readonly Language[] = ["ru", "uk", "en", "zh", "fr", "es", "de"];
const SUPPORTED_SET = new Set<string>(SUPPORTED);

/**
 * Picks the first supported app language from browser/device locale tags.
 * Falls back to English ("en") when none of the device languages are supported.
 */
export function detectDeviceLanguage(locales?: readonly string[] | null): Language {
  const candidates =
    locales ??
    (typeof navigator !== "undefined"
      ? Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : []
      : []);

  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const primary = raw.trim().toLowerCase().split(/[-_]/)[0];
    if (!primary) continue;
    const normalized = primary === "ua" ? "uk" : primary;
    if (SUPPORTED_SET.has(normalized)) {
      return normalized as Language;
    }
  }

  return "en";
}

export function resolveInitialGuestLanguage({
  hasSavedGuestSettings,
  preferredLang,
  navigatorLocales,
}: {
  hasSavedGuestSettings: boolean;
  preferredLang?: string | null;
  navigatorLocales?: readonly string[] | null;
}): Language | null {
  if (hasSavedGuestSettings) return null;
  if (preferredLang && SUPPORTED_SET.has(preferredLang)) {
    return preferredLang as Language;
  }
  return detectDeviceLanguage(navigatorLocales);
}
