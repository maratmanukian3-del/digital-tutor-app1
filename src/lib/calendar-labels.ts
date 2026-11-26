const CALENDAR_LOCALES: Record<string, string> = {
  ru: "ru-RU",
  uk: "uk-UA",
  en: "en-US",
  zh: "zh-CN",
  fr: "fr-FR",
  es: "es-ES",
  de: "de-DE",
};

/** UTC keeps label dates stable regardless of the device's time zone. */
export function calendarLabels(language: string) {
  const locale = CALENDAR_LOCALES[language] ?? CALENDAR_LOCALES.en;
  const monthFormat = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
  const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  return {
    months: Array.from({ length: 12 }, (_, month) =>
      monthFormat.format(new Date(Date.UTC(2024, month, 1))),
    ),
    weekdays: Array.from({ length: 7 }, (_, day) =>
      weekdayFormat.format(new Date(Date.UTC(2024, 0, 1 + day))),
    ),
  };
}
