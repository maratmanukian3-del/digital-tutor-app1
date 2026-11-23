import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  addPayment,
  buildPoints,
  currentDueDate,
  earnedIncome,
  isPaymentPaid,
  isPaymentOverdue,
  lessonDuration,
  lessonsForDate,
  moveLesson,
  paymentCredit,
  paymentCycles,
  paymentAmount,
  rangeIncome,
  recordLesson,
  removePayment,
  setLessonStatus,
  studentDebt,
  sumMoney,
  type Student,
} from "./tutor-data";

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
const date = (value: string) => new Date(`${value}T12:00:00`);
const expect = (actual: unknown) => ({
  toBe: (expected: unknown) => assert.equal(actual, expected),
  toHaveLength: (expected: number) =>
    assert.equal(Array.isArray(actual) ? actual.length : undefined, expected),
});

describe("Financial regression rules", () => {
  test("an unmarked past lesson does not earn 200", () => {
    expect(
      buildPoints(
        [student()],
        date("2026-06-01"),
        date("2026-06-01"),
        new Set(),
        date("2026-06-02"),
      )[0]?.income,
    ).toBe(0);
  });
  test("marking today's lesson earns 200 and removing the mark earns zero", () => {
    const day = date("2026-06-01");
    expect(buildPoints([student()], day, day, new Set(["s1"]), day)[0]?.income).toBe(200);
    expect(buildPoints([student()], day, day, new Set(), day)[0]?.income).toBe(0);
  });
  test("an explicit zero monthly amount does not fall back to the 200 lesson price", () => {
    expect(paymentAmount(student({ payAmount: 0 }))).toBe(0);
  });
  test("a June 1 payment is reset on July 1", () => {
    const s = student({ payDue: "2026-06-01", paidUntil: "2026-06-01" });
    expect(isPaymentPaid(s, date("2026-06-30"))).toBe(true);
    expect(currentDueDate(s, date("2026-07-01"))).toBe("2026-07-01");
    expect(isPaymentPaid(s, date("2026-07-01"))).toBe(false);
  });
  test("a student starting June 2 cannot generate a June 1 lesson", () => {
    expect(
      rangeIncome([student({ since: "2026-06-02" })], date("2026-06-01"), date("2026-06-01")),
    ).toBe(0);
  });
  test("confirmed 200 survives the next day without marking the next lesson", () => {
    const s = recordLesson(student({ weekdays: [1, 2] }), true, date("2026-06-01"));
    expect(earnedIncome([s], date("2026-06-01"), date("2026-06-02"), date("2026-06-02"))).toBe(200);
    expect(
      buildPoints([s], date("2026-06-02"), date("2026-06-02"), new Set(), date("2026-06-02"))[0]
        ?.income,
    ).toBe(0);
  });
  test("changing price to 350 does not rewrite the confirmed 200", () => {
    const s = { ...recordLesson(student(), true, date("2026-06-01")), price: 350 };
    expect(earnedIncome([s], date("2026-06-01"), date("2026-06-30"), date("2026-06-02"))).toBe(200);
  });
  test("marking twice does not double income and unmarking removes 200", () => {
    const day = date("2026-06-01");
    const s = recordLesson(recordLesson(student(), true, day), true, day);
    expect(earnedIncome([s], day, day, day)).toBe(200);
    expect(earnedIncome([recordLesson(s, false, day)], day, day, day)).toBe(0);
  });
  test("an unplanned confirmed lesson also earns 200 in analytics", () => {
    const day = date("2026-06-01");
    expect(earnedIncome([recordLesson(student({ weekdays: [] }), true, day)], day, day, day)).toBe(
      200,
    );
  });
  test("a 200 overdue payment becomes zero debt after marking paid", () => {
    const s = student({ payDue: "2026-06-01" });
    expect(studentDebt(s, date("2026-06-02"))).toBe(200);
    expect(studentDebt({ ...s, paidUntil: "2026-06-01" }, date("2026-06-02"))).toBe(0);
    expect(studentDebt(s, date("2026-06-01"))).toBe(0);
  });
  test("January 31 repeats February 28 and then March 31", () => {
    const s = student({ payDue: "2026-01-31" });
    expect(currentDueDate(s, date("2026-02-28"))).toBe("2026-02-28");
    expect(currentDueDate(s, date("2026-03-31"))).toBe("2026-03-31");
  });
  test("decimal totals use exact cents", () => {
    expect(sumMoney([0.1, 0.2])).toBe(0.3);
  });
  test("a June month plan has five Mondays at 200 each", () => {
    expect(rangeIncome([student()], date("2026-06-01"), date("2026-06-30"))).toBe(1000);
  });
  test("a week chart has exactly seven daily bars", () => {
    expect(
      buildPoints(
        [student()],
        date("2026-06-01"),
        date("2026-06-07"),
        new Set(),
        date("2026-06-01"),
      ),
    ).toHaveLength(7);
  });
});
describe("Lesson statuses, moves and partial payments", () => {
  test("an absent lesson earns nothing but stays in the schedule", () => {
    const s = setLessonStatus(student(), "2026-06-01", "absent", date("2026-06-02"));
    expect(earnedIncome([s], date("2026-06-01"), date("2026-06-01"), date("2026-06-02"))).toBe(0);
    expect(lessonsForDate([s], date("2026-06-01"))[0]?.status).toBe("absent");
  });

  test("a canceled lesson leaves the planned income", () => {
    const s = setLessonStatus(student(), "2026-06-01", "canceled", date("2026-06-02"));
    expect(rangeIncome([s], date("2026-06-01"), date("2026-06-30"))).toBe(800);
  });

  test("a moved lesson disappears from the source date and appears on the target one", () => {
    const s = moveLesson(student(), "2026-06-01", "2026-06-02", "18:00");
    expect(lessonsForDate([s], date("2026-06-01"))).toHaveLength(0);
    const target = lessonsForDate([s], date("2026-06-02"));
    expect(target).toHaveLength(1);
    expect(target[0]?.time).toBe("18:00");
    expect(target[0]?.movedFrom).toBe("2026-06-01");
    expect(rangeIncome([s], date("2026-06-01"), date("2026-06-30"))).toBe(1000);
  });

  test("duration defaults to 60 and keeps a custom value", () => {
    expect(lessonDuration(student())).toBe(60);
    expect(lessonDuration(student({ durationMin: 90 }))).toBe(90);
  });

  test("partial payments reduce the debt step by step", () => {
    const s = student({ payDue: "2026-06-01" });
    const first = addPayment(s, 120, date("2026-06-05"));
    expect(studentDebt(first, date("2026-06-10"))).toBe(80);
    expect(isPaymentPaid(first, date("2026-06-10"))).toBe(false);
    expect(isPaymentOverdue(first, date("2026-06-10"))).toBe(true);
    const second = addPayment(first, 80, date("2026-06-11"));
    expect(studentDebt(second, date("2026-06-11"))).toBe(0);
    expect(isPaymentPaid(second, date("2026-06-11"))).toBe(true);
  });

  test("an overpayment becomes a credit and is not counted as debt", () => {
    const s = addPayment(student({ payDue: "2026-06-01" }), 300, date("2026-06-03"));
    expect(paymentCredit(s, date("2026-06-03"))).toBe(100);
    expect(studentDebt(s, date("2026-07-02"))).toBe(100);
  });

  test("payments are allocated oldest first and survive reloads", () => {
    const june = addPayment(student({ payDue: "2026-06-01" }), 200, date("2026-06-03"));
    expect(paymentCycles(june, date("2026-07-02")).filter((c) => c.paid > 0)).toHaveLength(1);
    const removed = removePayment(june, june.payments?.[0]?.id ?? "");
    expect(studentDebt(removed, date("2026-07-02"))).toBe(400);
    expect(isPaymentPaid(removed, date("2026-06-03"))).toBe(false);
  });

  test("a legacy paidUntil closes earlier cycles without a negative credit", () => {
    const s = student({ payDue: "2026-05-01", paidUntil: "2026-06-01" });
    expect(studentDebt(s, date("2026-06-15"))).toBe(0);
    expect(paymentCredit(s, date("2026-06-15"))).toBe(0);
    expect(isPaymentPaid(s, date("2026-06-15"))).toBe(true);
  });

  test("a legacy paidUntil does not invent debt for months before it", () => {
    const s = student({ payDue: "2026-04-01", paidUntil: "2026-05-01" });
    expect(studentDebt(s, date("2026-06-15"))).toBe(200);
    expect(studentDebt(s, date("2026-05-10"))).toBe(0);
  });

  test("a lesson marked done twice still counts once with the right status", () => {
    const day = date("2026-06-01");
    const once = setLessonStatus(student(), "2026-06-01", "done", day);
    const twice = setLessonStatus(once, "2026-06-01", "done", day);
    expect(earnedIncome([twice], day, day, day)).toBe(200);
    expect(lessonsForDate([twice], day)[0]?.status).toBe("done");
  });
});
