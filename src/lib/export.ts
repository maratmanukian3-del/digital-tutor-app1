import type { Settings } from "./app-settings";
import { CURRENCY_SYMBOL } from "./app-settings";
import {
  eachDay,
  earnedIncome,
  iso,
  lessonsForDate,
  paymentAmount,
  paymentRecords,
  studentDebt,
  type Slot,
  type Student,
} from "./tutor-data";

/** Скачать текст как файл (работает и на мобильных) */
export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const escapeCell = (value: unknown): string => {
  const text = value == null ? "" : String(value);
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** CSV с BOM и точкой с запятой — открывается в Excel без настроек */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return `\uFEFF${rows.map((row) => row.map(escapeCell).join(";")).join("\r\n")}`;
}

const DATE_LABEL = (value: string, locale: string) => {
  const d = new Date(`${value}T00:00:00`);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString(locale);
};

/** Отчёт по урокам и доходу за период */
export function buildIncomeCsv(
  students: Student[],
  from: Date,
  to: Date,
  settings: Settings,
): string {
  const locale =
    settings.language === "uk" ? "uk-UA" : settings.language === "en" ? "en-GB" : "ru-RU";
  const cur = CURRENCY_SYMBOL[settings.currency];
  const rows: (string | number)[][] = [
    [
      "Дата",
      "Ученик",
      "Уровень",
      "Время",
      "Длительность, мин",
      "Статус",
      "Сумма",
      `Валюта (${cur})`,
      "Платёж/цикл",
      "Долг",
    ],
  ];
  for (const day of eachDay(from, to)) {
    for (const slot of lessonsForDate(students, day)) {
      const s = slot.student;
      const confirmed = s.completedLessons?.[slot.date];
      rows.push([
        DATE_LABEL(slot.date, locale),
        s.name,
        s.level,
        slot.time,
        slot.durationMin,
        slot.status,
        slot.status === "canceled" || slot.status === "absent" ? 0 : (confirmed ?? s.price),
        settings.currency,
        paymentAmount(s),
        studentDebt(s, to),
      ]);
    }
  }
  const slots = eachDay(from, to).flatMap((day) => lessonsForDate(students, day));
  const total = earnedIncome(students, from, to, to);
  rows.push([]);
  rows.push(["Итого уроков", slots.filter((s) => s.status !== "canceled").length]);
  rows.push(["Отменено", slots.filter((s) => s.status === "canceled").length]);
  rows.push(["Не пришёл", slots.filter((s) => s.status === "absent").length]);
  rows.push(["Подтверждённый доход", total, settings.currency]);
  return toCsv(rows);
}

/** Отчёт по ученикам: долг, план, история платежей */
export function buildPaymentsCsv(
  students: Student[],
  settings: Settings,
  now = new Date(),
): string {
  const cur = CURRENCY_SYMBOL[settings.currency];
  const rows: (string | number)[][] = [
    ["Ученик", "Период", `${cur}/мес`, "Долг", "Всего оплачено", "Платёж", "Дата", "Комментарий"],
  ];
  for (const s of students) {
    const payments = paymentRecords(s);
    const debt = studentDebt(s, now);
    const total = payments.reduce((sum, p) => sum + p.amount, 0);
    if (!payments.length) {
      rows.push([s.name, s.payDue ?? "", paymentAmount(s), debt, 0, "", "", ""]);
      continue;
    }
    for (const p of payments) {
      rows.push([
        s.name,
        s.payDue ?? "",
        paymentAmount(s),
        debt,
        total,
        p.amount,
        p.date,
        p.note ?? p.method ?? "",
      ]);
    }
  }
  return toCsv(rows);
}

/** Полный бэкап данных — можно сохранить и восстановить вручную */
export function buildBackup(
  students: Student[],
  settings: Settings,
  extra: Record<string, unknown> = {},
): string {
  return JSON.stringify(
    {
      app: "Digital Tutor",
      version: 2,
      exportedAt: new Date().toISOString(),
      settings,
      students,
      ...extra,
    },
    null,
    2,
  );
}

/** Проверка и разбор файла бэкапа */
export function parseBackup(
  text: string,
): { students: Student[]; settings?: Partial<Settings> } | null {
  try {
    const data = JSON.parse(text) as { students?: Student[]; settings?: Partial<Settings> };
    if (!Array.isArray(data.students)) return null;
    const students = data.students.filter(
      (s): s is Student => !!s && typeof s.id === "string" && typeof s.name === "string",
    );
    return { students, settings: data.settings };
  } catch {
    return null;
  }
}

/** Слоты периода — для .ics и предпросмотра отчёта */
export function periodSlots(students: Student[], from: Date, to: Date): Slot[] {
  return eachDay(from, to).flatMap((day) => lessonsForDate(students, day));
}

/** Название файла с датой */
export function datedName(base: string, ext: string, date = new Date()): string {
  return `${base}-${iso(date)}.${ext}`;
}
