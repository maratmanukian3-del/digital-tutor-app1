import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  buildStudentPortalShareMessage,
  buildStudentPortalSnapshot,
  buildStudentPortalUrl,
  decodeStudentPortal,
  encodeStudentPortal,
  ensureStudentPortalToken,
} from "./student-portal";
import type { Student } from "./tutor-data";

function makeStudent(overrides: Partial<Student> = {}): Student {
  return {
    id: "st-42",
    name: "Алина Коваль",
    age: 14,
    level: "English B2",
    price: 550,
    time: "16:30",
    note: "Секретная заметка репетитора про поведение на уроке",
    homework: "Unit 5, ex. 3-6 + essay draft",
    homeworkDate: "2026-12-05",
    materials: "https://example.com/workbook.pdf",
    telegram: "@alina_k",
    submitted: false,
    done: false,
    weekdays: [1, 4], // Mon & Thu
    payDue: "2026-12-01",
    payAmount: 2200,
    paymentHistory: [
      {
        id: "p1",
        date: "2026-12-01",
        amount: 1100,
        cycleDue: "2026-12-01",
      },
    ],
    portalToken: "tok_abc123456",
    portalEnabled: true,
    ...overrides,
  };
}

describe("Student & parent portal helpers", () => {
  test("ensureStudentPortalToken preserves valid token and generates safe token when empty", () => {
    assert.equal(ensureStudentPortalToken("valid_token_99"), "valid_token_99");
    const generated = ensureStudentPortalToken("");
    assert.ok(generated.length >= 12);
    assert.match(generated, /^[a-zA-Z0-9_-]+$/);
  });

  test("buildStudentPortalSnapshot collects upcoming lessons with reschedules, exclusions, and payment state while excluding tutor private note", () => {
    // Thursday 2026-12-03 10:00
    const now = new Date(2026, 11, 3, 10, 0, 0);
    const student = makeStudent({
      cancelledDates: { "2026-12-07": true }, // Cancel Monday Dec 7
      rescheduledLessons: {
        "2026-12-10": { toDate: "2026-12-11", toTime: "18:00" }, // Move Thu Dec 10 -> Fri Dec 11
      },
    });

    const snap = buildStudentPortalSnapshot({
      student,
      tutorUserId: "user-123",
      tutorName: "Анна Петрова",
      tutorSubject: "English",
      tutorEmail: "anna@example.com",
      tutorPhone: "+380501234567",
      currency: "UAH",
      language: "ru",
      now,
      lookaheadDays: 10,
    });

    assert.equal(snap.sid, "st-42");
    assert.equal(snap.sn, "Алина Коваль");
    assert.equal(snap.lv, "English B2");
    assert.equal(snap.tn, "Анна Петрова");
    assert.equal(snap.hw, "Unit 5, ex. 3-6 + essay draft");
    assert.equal(snap.hwd, "2026-12-05");
    assert.equal(snap.hws, false);
    assert.equal(snap.mat, "https://example.com/workbook.pdf");

    // Check privacy: private tutor note is NOT serialized in portal snapshot
    const serialized = JSON.stringify(snap);
    assert.equal(serialized.includes("Секретная заметка"), false);

    // Check upcoming lessons:
    // Dec 3 (Thu) included, Dec 7 (Mon) cancelled, Dec 11 (Fri) moved from Dec 10
    const dates = snap.ul.map((l) => l.date);
    assert.equal(dates.includes("2026-12-03"), true);
    assert.equal(dates.includes("2026-12-07"), false);
    assert.equal(dates.includes("2026-12-10"), false);
    const moved = snap.ul.find((l) => l.date === "2026-12-11");
    assert.ok(moved);
    assert.equal(moved.time, "18:00");
    assert.equal(moved.rescheduledFrom, "2026-12-10");

    // Check payment state: 2200 cycle, 1100 paid, due 2026-12-01 -> overdue on Dec 3
    assert.equal(snap.pay.amt, 2200);
    assert.equal(snap.pay.paid, 1100);
    assert.equal(snap.pay.debt, 1100);
    assert.equal(snap.pay.status, "overdue");
    assert.equal(snap.pay.due, "2026-12-01");
    assert.equal(snap.pay.daysOverdue, 2);

    // Check non-overdue upcoming cycle still reports remaining balance & due status
    const upcomingSnap = buildStudentPortalSnapshot({
      student: makeStudent({
        payDue: "2026-12-15",
        paymentHistory: [],
      }),
      tutorName: "Анна Петрова",
      currency: "UAH",
      now,
    });
    assert.equal(upcomingSnap.pay.status, "due");
    assert.equal(upcomingSnap.pay.debt, 2200);
    assert.equal(upcomingSnap.pay.due, "2026-12-15");
  });

  test("encodeStudentPortal and decodeStudentPortal round-trip UTF-8 Cyrillic & CJK safely", () => {
    const now = new Date(2026, 11, 3, 10, 0, 0);
    const snap = buildStudentPortalSnapshot({
      student: makeStudent({ name: "Алина · 张敏", level: "HSK 4" }),
      tutorName: "Олег",
      currency: "USD",
      now,
    });

    const encoded = encodeStudentPortal(snap);
    assert.ok(encoded.length > 20);
    const decoded = decodeStudentPortal(`#${encoded}`);
    assert.deepEqual(decoded, snap);
    assert.equal(decodeStudentPortal("#invalid!!!"), null);
    assert.equal(decodeStudentPortal(""), null);
  });

  test("buildStudentPortalUrl includes live query params when uid & token are provided", () => {
    const now = new Date(2026, 11, 3, 10, 0, 0);
    const snap = buildStudentPortalSnapshot({
      student: makeStudent(),
      tutorUserId: "tutor-u1",
      tutorName: "Анна",
      currency: "UAH",
      now,
    });

    const url = buildStudentPortalUrl({
      origin: "https://digitaltutor.example",
      snapshot: snap,
    });
    const parsed = new URL(url);
    assert.equal(parsed.pathname, "/s");
    assert.equal(parsed.searchParams.get("u"), "tutor-u1");
    assert.equal(parsed.searchParams.get("s"), "st-42");
    assert.equal(parsed.searchParams.get("k"), "tok_abc123456");
    assert.ok(parsed.hash.startsWith("#"));
  });

  test("buildStudentPortalShareMessage generates localized invites across all 7 languages", () => {
    const langs = ["ru", "uk", "en", "zh", "fr", "es", "de"] as const;
    for (const language of langs) {
      const msg = buildStudentPortalShareMessage({
        studentName: "Алина",
        url: "https://example.com/s#abc",
        language,
      });
      assert.ok(msg.includes("Алина"));
      assert.ok(msg.includes("https://example.com/s#abc"));
    }
  });
});
