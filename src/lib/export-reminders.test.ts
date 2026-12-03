import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  buildFinancialReportHtml,
  buildGoogleCalendarUrl,
  buildIcsCalendar,
  escapeIcsText,
} from "./calendar-export";
import { buildTelegramUrl, formatReminderTemplate, normalizeTelegramTarget } from "./reminders";
import type { Student } from "./tutor-data";

const demoStudent = (patch: Partial<Student> = {}): Student => ({
  id: "s1",
  name: "Анна, Иванова",
  age: 14,
  level: "English B1; Group",
  price: 500,
  time: "15:30",
  note: "",
  homework: "Unit 5\nEx 2",
  submitted: false,
  done: false,
  weekdays: [1],
  ...patch,
});

describe("ICS & Google Calendar export", () => {
  test("escapes RFC5545 special characters cleanly", () => {
    assert.equal(escapeIcsText("A, B; C\\D\nLine2"), "A\\, B\\; C\\\\D\\nLine2");
  });

  test("builds valid VCALENDAR VEVENT blocks for scheduled lessons", () => {
    const ics = buildIcsCalendar(
      [demoStudent()],
      new Date("2026-06-01T12:00:00"),
      new Date("2026-06-07T12:00:00"),
    );
    assert.match(ics, /BEGIN:VCALENDAR/);
    assert.match(ics, /BEGIN:VEVENT/);
    assert.match(ics, /DTSTART:20260601T153000/);
    assert.match(ics, /DTEND:20260601T163000/);
    assert.match(ics, /SUMMARY:Анна\\, Иванова \(English B1\\; Group\)/);
    assert.match(ics, /END:VCALENDAR/);

    const customDurIcs = buildIcsCalendar(
      [demoStudent({ durationMin: 45, weekdays: [1, 6], dayTimes: { 6: "11:00" } })],
      new Date("2026-06-01T12:00:00"),
      new Date("2026-06-07T12:00:00"),
    );
    assert.match(customDurIcs, /DTSTART:20260601T153000/);
    assert.match(customDurIcs, /DTEND:20260601T161500/);
    assert.match(customDurIcs, /DTSTART:20260606T110000/);
    assert.match(customDurIcs, /DTEND:20260606T114500/);
  });

  test("builds Google Calendar template URL with encoded title and dates", () => {
    const url = buildGoogleCalendarUrl({
      title: "Урок · Мария",
      dateIso: "2026-06-01",
      time: "23:30",
      durationMin: 60,
      details: "Тест",
    });
    assert.match(url, /^https:\/\/calendar\.google\.com\/calendar\/render\?/);
    assert.match(url, /dates=20260601T233000%2F20260602T003000/);
  });
});

describe("Telegram 1-click reminder URLs", () => {
  test("normalizes @username, t.me URL, and phone numbers cleanly", () => {
    assert.equal(normalizeTelegramTarget("@ivan_tutor"), "ivan_tutor");
    assert.equal(normalizeTelegramTarget("https://t.me/maria_eng?start=1"), "maria_eng");
    assert.equal(normalizeTelegramTarget("+38 (067) 123-45-67"), "+380671234567");
    assert.equal(normalizeTelegramTarget("   "), null);
  });

  test("builds direct chat link when handle exists and share link otherwise", () => {
    const direct = buildTelegramUrl("Привет!", "@ivan_99");
    assert.equal(direct, "https://t.me/ivan_99?text=%D0%9F%D1%80%D0%B8%D0%B2%D0%B5%D1%82!");

    const share = buildTelegramUrl("Привет!", "");
    assert.equal(share, "https://t.me/share/url?text=%D0%9F%D1%80%D0%B8%D0%B2%D0%B5%D1%82!");
  });

  test("formats reminder template variables cleanly", () => {
    const text = formatReminderTemplate("Урок {date} в {time} для {name}", {
      name: "Олег",
      date: "28.11.2026",
      time: "16:00",
    });
    assert.equal(text, "Урок 28.11.2026 в 16:00 для Олег");
  });
});

describe("HTML Financial Report export", () => {
  const baseArgs = {
    title: "Financial Report",
    periodLabel: "November 2026",
    cur: "$",
    labels: {
      lessons: "Lessons",
      earned: "Earned",
      received: "Received",
      debt: "Debt",
      student: "Student",
      total: "Total",
      historyTitle: "Payment History",
      date: "Date",
      amount: "Amount",
      note: "Note",
    },
    totals: {
      lessons: 4,
      earned: 1200,
      received: 1000,
      debt: 200,
    },
    rows: [
      {
        studentId: "s1",
        name: "Alice",
        lessonsCount: 4,
        lessonsIncome: 1200,
        paymentsReceived: 1000,
        debt: 200,
      },
    ],
    payments: [],
  };

  test('defaults to English <html lang="en"> when lang is omitted', () => {
    const html = buildFinancialReportHtml(baseArgs);
    assert.match(html, /<html lang="en">/);
  });

  test("uses explicit lang and locale cleanly", () => {
    const htmlUk = buildFinancialReportHtml({
      ...baseArgs,
      lang: "uk",
      locale: "uk-UA",
    });
    assert.match(htmlUk, /<html lang="uk">/);

    const htmlEn = buildFinancialReportHtml({
      ...baseArgs,
      lang: "en",
      locale: "en-US",
    });
    assert.match(htmlEn, /<html lang="en">/);
    assert.match(htmlEn, /1,200 \$/);
  });
});
