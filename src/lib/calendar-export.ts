import { normalizeDurationMin } from "./lesson-time";
import {
  addDays,
  eachDay,
  iso,
  lessonsOnDate,
  type FinancialReportPayment,
  type FinancialReportRow,
  type Student,
} from "./tutor-data";

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

export function addMinutesToTime(
  time: string,
  minutes: number,
): { time: string; dayOffset: number } {
  const [hRaw, mRaw] = (time || "12:00").split(":").map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 12;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const total = h * 60 + m + minutes;
  const dayOffset = Math.floor(total / 1440);
  const mod = ((total % 1440) + 1440) % 1440;
  const nh = Math.floor(mod / 60);
  const nm = mod % 60;
  return {
    time: `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`,
    dayOffset,
  };
}

export function formatIcsLocalDateTime(dateIso: string, time: string): string {
  const cleanDate = dateIso.slice(0, 10).replace(/-/g, "");
  const [hRaw, mRaw] = (time || "12:00").split(":").map(Number);
  const h = String(Number.isFinite(hRaw) ? hRaw : 12).padStart(2, "0");
  const m = String(Number.isFinite(mRaw) ? mRaw : 0).padStart(2, "0");
  return `${cleanDate}T${h}${m}00`;
}

export function buildGoogleCalendarUrl(params: {
  title: string;
  dateIso: string;
  time: string;
  durationMin?: number;
  details?: string;
}): string {
  const durationMin = params.durationMin ?? 60;
  const startDt = formatIcsLocalDateTime(params.dateIso, params.time);
  const endCalc = addMinutesToTime(params.time, durationMin);
  const baseDate = new Date(`${params.dateIso.slice(0, 10)}T12:00:00`);
  const endDateIso =
    endCalc.dayOffset !== 0 && Number.isFinite(baseDate.getTime())
      ? iso(addDays(baseDate, endCalc.dayOffset))
      : params.dateIso;
  const endDt = formatIcsLocalDateTime(endDateIso, endCalc.time);

  const query = new URLSearchParams({
    action: "TEMPLATE",
    text: params.title,
    dates: `${startDt}/${endDt}`,
  });
  if (params.details?.trim()) {
    query.set("details", params.details.trim());
  }
  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

export function buildIcsCalendar(
  students: Student[],
  from: Date,
  to: Date,
  options?: { durationMin?: number; calendarName?: string },
): string {
  const durationMin = options?.durationMin ?? 60;
  const calName = options?.calendarName ?? "Digital Tutor";
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Digital Tutor//Schedule//EN",
    "CALSCALE:GREGORIAN",
    `X-WR-CALNAME:${escapeIcsText(calName)}`,
  ];

  for (const dayDate of eachDay(from, to)) {
    const dateKey = iso(dayDate);
    for (const l of lessonsOnDate(students, dayDate)) {
      const startDt = formatIcsLocalDateTime(dateKey, l.time);
      const itemDuration =
        l.durationMin != null ? normalizeDurationMin(l.durationMin) : durationMin;
      const endCalc = addMinutesToTime(l.time, itemDuration);
      const endDateIso =
        endCalc.dayOffset !== 0 ? iso(addDays(dayDate, endCalc.dayOffset)) : dateKey;
      const endDt = formatIcsLocalDateTime(endDateIso, endCalc.time);
      const summary = l.level ? `${l.name} (${l.level})` : l.name;
      const descParts = [l.level, l.homework].filter(Boolean);

      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${l.id}-${dateKey}-${l.time.replace(":", "")}@digital-tutor`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART:${startDt}`);
      lines.push(`DTEND:${endDt}`);
      lines.push(`SUMMARY:${escapeIcsText(summary)}`);
      if (descParts.length > 0) {
        lines.push(`DESCRIPTION:${escapeIcsText(descParts.join(" — "))}`);
      }
      lines.push("END:VEVENT");
    }
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

export function downloadIcsFile(filename: string, content: string): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".ics") ? filename : `${filename}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildFinancialReportHtml(params: {
  title: string;
  periodLabel: string;
  cur: string;
  lang?: string;
  locale?: string;
  labels: {
    lessons: string;
    earned: string;
    received: string;
    debt: string;
    student: string;
    total: string;
    historyTitle: string;
    date: string;
    amount: string;
    note: string;
  };
  totals: {
    lessons: number;
    earned: number;
    received: number;
    debt: number;
  };
  rows: FinancialReportRow[];
  payments: FinancialReportPayment[];
}): string {
  const { title, periodLabel, cur, lang = "en", locale, labels, totals, rows, payments } = params;
  const fmtNum = (n: number) => (locale ? n.toLocaleString(locale) : String(n));
  const rowHtml = rows
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.name)}</td><td class="num">${r.lessonsCount}</td><td class="num">${fmtNum(r.lessonsIncome)} ${escapeHtml(cur)}</td><td class="num">${fmtNum(r.paymentsReceived)} ${escapeHtml(cur)}</td><td class="num">${fmtNum(r.debt)} ${escapeHtml(cur)}</td></tr>`,
    )
    .join("");
  const payHtml = payments
    .map(
      (p) =>
        `<tr><td>${escapeHtml(p.date)}</td><td>${escapeHtml(p.studentName)}</td><td class="num">${fmtNum(p.amount)} ${escapeHtml(cur)}</td><td>${escapeHtml(p.note ?? "")}</td></tr>`,
    )
    .join("");

  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(title)} — ${escapeHtml(periodLabel)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #111827; margin: 32px; line-height: 1.45; }
  h1 { margin: 0 0 4px; font-size: 22px; }
  .sub { color: #6b7280; margin: 0 0 20px; font-size: 14px; }
  .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 24px; }
  .card { border: 1px solid #e5e7eb; border-radius: 10px; padding: 12px 14px; }
  .card .k { font-size: 12px; color: #6b7280; }
  .card .v { font-size: 18px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
  th, td { border-bottom: 1px solid #e5e7eb; padding: 8px 10px; text-align: left; }
  th { color: #6b7280; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; }
  td.num, th.num { text-align: right; font-variant-numeric: tabular-nums; }
  tfoot td { font-weight: 700; border-top: 2px solid #d1d5db; }
</style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <p class="sub">${escapeHtml(periodLabel)}</p>
  <div class="grid">
    <div class="card"><div class="k">${escapeHtml(labels.lessons)}</div><div class="v">${totals.lessons}</div></div>
    <div class="card"><div class="k">${escapeHtml(labels.earned)}</div><div class="v">${fmtNum(totals.earned)} ${escapeHtml(cur)}</div></div>
    <div class="card"><div class="k">${escapeHtml(labels.received)}</div><div class="v">${fmtNum(totals.received)} ${escapeHtml(cur)}</div></div>
    <div class="card"><div class="k">${escapeHtml(labels.debt)}</div><div class="v">${fmtNum(totals.debt)} ${escapeHtml(cur)}</div></div>
  </div>
  <table>
    <thead><tr><th>${escapeHtml(labels.student)}</th><th class="num">${escapeHtml(labels.lessons)}</th><th class="num">${escapeHtml(labels.earned)}</th><th class="num">${escapeHtml(labels.received)}</th><th class="num">${escapeHtml(labels.debt)}</th></tr></thead>
    <tbody>${rowHtml}</tbody>
    <tfoot><tr><td>${escapeHtml(labels.total)}</td><td class="num">${totals.lessons}</td><td class="num">${fmtNum(totals.earned)} ${escapeHtml(cur)}</td><td class="num">${fmtNum(totals.received)} ${escapeHtml(cur)}</td><td class="num">${fmtNum(totals.debt)} ${escapeHtml(cur)}</td></tr></tfoot>
  </table>
  ${
    payments.length > 0
      ? `<h2>${escapeHtml(labels.historyTitle)}</h2>
         <table>
           <thead><tr><th>${escapeHtml(labels.date)}</th><th>${escapeHtml(labels.student)}</th><th class="num">${escapeHtml(labels.amount)}</th><th>${escapeHtml(labels.note)}</th></tr></thead>
           <tbody>${payHtml}</tbody>
         </table>`
      : ""
  }
</body>
</html>`;
}

export function downloadHtmlFile(filename: string, html: string): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename.endsWith(".html") ? filename : `${filename}.html`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
