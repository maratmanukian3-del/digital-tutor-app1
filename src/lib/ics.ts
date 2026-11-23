import type { Slot } from "./tutor-data";

/** Дата и время урока из ISO-даты и строки HH:MM (локальное время) */
export function slotStart(dateISO: string, time: string): Date {
  const [h, m] = (time || "00:00").split(":").map(Number);
  const [y, mo, d] = dateISO.split("-").map(Number);
  return new Date(y, (mo || 1) - 1, d || 1, h || 0, m || 0, 0, 0);
}

function formatUtc(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}` +
    `T${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`
  );
}

function icsEscape(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/** Ссылка «добавить в Google Календарь» на конкретный урок */
export function googleCalendarUrl(slot: Slot, title: string, details = ""): string {
  const start = slotStart(slot.date, slot.time);
  const end = new Date(start.getTime() + slot.durationMin * 60_000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${formatUtc(start)}/${formatUtc(end)}`,
    details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** Файл календаря со всеми уроками периода */
export function buildICS(slots: Slot[], title = "Digital Tutor"): string {
  const now = formatUtc(new Date());
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Digital Tutor//Lessons//RU",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${icsEscape(title)}`,
  ];
  for (const slot of slots) {
    if (slot.status === "canceled") continue;
    const start = slotStart(slot.date, slot.time);
    const end = new Date(start.getTime() + slot.durationMin * 60_000);
    const summary = `Урок: ${slot.student.name}`;
    const description = [
      slot.student.level ? `Уровень: ${slot.student.level}` : "",
      slot.status === "absent" ? "Ученик не пришёл" : "",
      slot.student.materials ? `Материалы: ${slot.student.materials}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${slot.student.id}-${slot.date}-${slot.time.replace(":", "")}@digital-tutor`,
      `DTSTAMP:${now}`,
      `DTSTART:${formatUtc(start)}`,
      `DTEND:${formatUtc(end)}`,
      `SUMMARY:${icsEscape(summary)}`,
      description ? `DESCRIPTION:${icsEscape(description)}` : "",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.filter(Boolean).join("\r\n");
}
