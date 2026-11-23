import { useSettings } from "./app-settings";

type Forms = { one: string; few: string; many: string };

/** Склонение по числу для ru/uk; для остальных языков — one/many */
export function pluralWord(count: number, forms: Forms, language: string): string {
  const n = Math.abs(Math.round(count));
  if (language === "ru" || language === "uk") {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return forms.one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms.few;
    return forms.many;
  }
  return n === 1 ? forms.one : forms.many;
}

/** Готовые формы для счётчиков уроков и учеников */
export function usePlural() {
  const { t, settings } = useSettings();
  const lang = settings.language;
  return {
    lessons: (n: number) =>
      pluralWord(
        n,
        { one: t("feat_lesson_one"), few: t("feat_lesson_few"), many: t("feat_lesson_many") },
        lang,
      ),
    students: (n: number) =>
      pluralWord(
        n,
        { one: t("feat_student_one"), few: t("feat_student_few"), many: t("feat_student_many") },
        lang,
      ),
  };
}
