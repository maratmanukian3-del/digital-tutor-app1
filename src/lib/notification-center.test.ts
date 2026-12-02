import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  buildNotificationAlerts,
  computeUnreadCounts,
  getLocalizedNews,
  notificationReadStorageKey,
  parseTimeMinutes,
  type NotificationLang,
} from "./notification-center";
import { addDays, iso, type Student } from "./tutor-data";

function makeStudent(overrides: Partial<Student> = {}): Student {
  return {
    id: "st-1",
    name: "Алина Коваль",
    age: 15,
    level: "English B2",
    price: 550,
    time: "14:30",
    note: "",
    homework: "",
    submitted: false,
    done: false,
    weekdays: [3], // Wednesday
    ...overrides,
  };
}

describe("notification-center", () => {
  test("parseTimeMinutes validates HH:MM inputs cleanly", () => {
    assert.equal(parseTimeMinutes("09:05"), 9 * 60 + 5);
    assert.equal(parseTimeMinutes("23:59"), 23 * 60 + 59);
    assert.equal(parseTimeMinutes("24:00"), null);
    assert.equal(parseTimeMinutes("invalid"), null);
    assert.equal(parseTimeMinutes(""), null);
  });

  test("buildNotificationAlerts surfaces upcoming soon lessons, unmarked lessons, and overdue payments in priority order", () => {
    // Wed Dec 2, 2026 14:00 local time
    const now = new Date(2026, 11, 2, 14, 0, 0);
    const todayKey = iso(now);
    const fiveDaysAgoKey = iso(addDays(now, -5));
    const twoDaysAheadKey = iso(addDays(now, 2));

    const students: Student[] = [
      // Soon lesson in 30 minutes (14:30)
      makeStudent({
        id: "st-soon",
        name: "Максим",
        time: "14:30",
        weekdays: [now.getDay()],
      }),
      // Earlier unmarked lesson (10:00) + overdue payment
      makeStudent({
        id: "st-overdue",
        name: "София",
        time: "10:00",
        weekdays: [now.getDay()],
        payDue: fiveDaysAgoKey,
        payAmount: 4000,
        paymentHistory: [],
      }),
      // Already done lesson today should NOT emit a lesson alert, but upcoming payment within 2 days should
      makeStudent({
        id: "st-done-pay-soon",
        name: "Даниил",
        time: "16:00",
        weekdays: [now.getDay()],
        completedLessons: { [todayKey]: 550 },
        payDue: twoDaysAheadKey,
        payAmount: 2400,
        paymentHistory: [],
      }),
    ];

    const alerts = buildNotificationAlerts({ students, now });
    const kinds = alerts.map((a) => `${a.kind}:${"studentId" in a ? a.studentId : a.planName}`);

    assert.equal(kinds[0], "lesson_soon:st-soon");
    assert.ok(kinds.includes("payment_overdue:st-overdue"));
    assert.ok(kinds.includes("lesson_unmarked:st-overdue"));
    assert.ok(kinds.includes("payment_soon:st-done-pay-soon"));
    assert.ok(!kinds.some((k) => k.startsWith("lesson_today:st-done-pay-soon")));
    assert.ok(!kinds.some((k) => k.startsWith("lesson_soon:st-done-pay-soon")));
  });

  test("falls back to tomorrow's lessons when today has no remaining lessons", () => {
    const now = new Date(2026, 11, 2, 14, 0, 0);
    const tomorrow = addDays(now, 1);
    const students: Student[] = [
      makeStudent({
        id: "st-tom",
        name: "Ольга",
        time: "11:15",
        weekdays: [tomorrow.getDay()],
      }),
    ];

    const alerts = buildNotificationAlerts({ students, now });
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].kind, "lesson_tomorrow");
    if (alerts[0].kind === "lesson_tomorrow") {
      assert.equal(alerts[0].studentName, "Ольга");
      assert.equal(alerts[0].time, "11:15");
    }
  });

  test("includes subscription expiry alert when <= 3 days remain", () => {
    const now = new Date(2026, 11, 2, 14, 0, 0);
    const alerts = buildNotificationAlerts({
      students: [],
      now,
      subscriptionExpiry: {
        plan: "pro",
        daysLeft: 2,
        expiresAt: "2026-12-04T12:00:00.000Z",
      },
    });
    assert.equal(alerts.length, 1);
    assert.equal(alerts[0].kind, "subscription_expiring");
    if (alerts[0].kind === "subscription_expiring") {
      assert.equal(alerts[0].planName, "Premium Pro");
      assert.equal(alerts[0].daysLeft, 2);
    }
  });

  test("getLocalizedNews returns non-empty translated entries for all 7 languages", () => {
    const langs: NotificationLang[] = ["ru", "uk", "en", "zh", "fr", "es", "de"];
    for (const lang of langs) {
      const items = getLocalizedNews(lang);
      assert.ok(items.length >= 3);
      for (const item of items) {
        assert.ok(item.id.length > 0);
        assert.ok(item.publishedAt.length === 10);
        assert.ok(item.title.trim().length > 0);
        assert.ok(item.body.trim().length > 0);
      }
    }
  });

  test("computeUnreadCounts and account-scoped storage keys track alerts and news accurately", () => {
    const alerts = [{ id: "a1" }, { id: "a2" }];
    const news = [{ id: "n1" }, { id: "n2" }, { id: "n3" }];
    const counts = computeUnreadCounts({
      alerts,
      news,
      readIds: { a1: true, n1: true, n2: true },
    });
    assert.deepEqual(counts, { unreadAlerts: 1, unreadNews: 1, totalUnread: 2 });
    assert.notEqual(notificationReadStorageKey("user-a"), notificationReadStorageKey("user-b"));
  });
});
