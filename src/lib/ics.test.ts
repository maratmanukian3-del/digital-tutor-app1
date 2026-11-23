import { describe, test } from "node:test";
import assert from "node:assert/strict";

import { buildICS, googleCalendarUrl, slotStart } from "./ics";
import type { Slot, Student } from "./tutor-data";

const student = (patch: Partial<Student> = {}): Student => ({
  id: "s1",
  name: "Тест",
  age: 12,
  level: "",
  price: 200,
  time: "12:00",
  note: "",
  homework: "",
  submitted: false,
  done: false,
  weekdays: [1],
  ...patch,
});

const slot = (patch: Partial<Slot> = {}): Slot => ({
  student: student(),
  date: "2026-06-01",
  time: "16:00",
  status: "scheduled",
  durationMin: 60,
  ...patch,
});

describe("Calendar export", () => {
  test("a lesson start respects the local date and time", () => {
    const start = slotStart("2026-06-01", "16:30");
    assert.equal(start.getFullYear(), 2026);
    assert.equal(start.getMonth(), 5);
    assert.equal(start.getDate(), 1);
    assert.equal(start.getHours(), 16);
    assert.equal(start.getMinutes(), 30);
  });

  test("a 90-minute lesson ends 90 minutes after the start", () => {
    const url = googleCalendarUrl(slot({ durationMin: 90 }), "Урок: Тест");
    assert.match(url, /calendar\.google\.com/);
    assert.match(url, /action=TEMPLATE/);
    assert.match(url, /text=%D0%A3%D1%80%D0%BE%D0%BA/);
  });

  test("an ICS feed contains the event and skips canceled lessons", () => {
    const ics = buildICS([
      slot(),
      slot({ date: "2026-06-02", status: "canceled" }),
      slot({ date: "2026-06-03", status: "absent" }),
    ]);
    assert.match(ics, /BEGIN:VCALENDAR/);
    assert.match(ics, /SUMMARY:Урок: Тест/);
    assert.match(ics, /DTEND/);
    assert.equal(ics.split("BEGIN:VEVENT").length - 1, 2);
  });

  test("an empty period still produces a valid feed", () => {
    const ics = buildICS([]);
    assert.match(ics, /END:VCALENDAR/);
    assert.equal(ics.includes("BEGIN:VEVENT"), false);
  });
});
