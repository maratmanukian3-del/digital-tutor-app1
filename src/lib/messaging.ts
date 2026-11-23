import { slotStart } from "./ics";
import type { Student } from "./tutor-data";

/** Напоминание клиенту: дата, время и текст сообщения */
export function reminderMessage(
  student: Student,
  dateISO: string,
  time: string,
  locale: string,
  template: string,
): string {
  const date = slotStart(dateISO, time);
  const human = date.toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    weekday: "short",
  });
  return template.replace("{name}", student.name).replace("{date}", human).replace("{time}", time);
}

/** Ссылка в Telegram с готовым текстом */
export function telegramUrl(student: Student, text: string): string {
  const handle = (student.telegram ?? "")
    .trim()
    .replace(/^@/, "")
    .replace(/^https?:\/\/t\.me\//, "");
  const encoded = encodeURIComponent(text);
  if (handle) return `https://t.me/${handle}?text=${encoded}`;
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return `https://t.me/share/url?url=${encodeURIComponent(origin)}&text=${encoded}`;
}

/** Ссылка в WhatsApp с готовым текстом (если указан телефон) */
export function whatsappUrl(student: Student, text: string): string | null {
  const digits = (student.phone ?? "").replace(/[^\d]/g, "");
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
