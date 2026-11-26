import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  addMonthsToIso,
  buildPoints,
  currentDueDate,
  earnedIncome,
  isPaymentPaid,
  nextPaymentDate,
  paymentAmount,
  rangeIncome,
  recordLesson,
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
    const s = student({ payDue: "2026-06-01", payAmount: 200 });
    expect(studentDebt(s, date("2026-06-02"))).toBe(200);
    expect(studentDebt({ ...s, paidUntil: "2026-06-01" }, date("2026-06-02"))).toBe(0);
    expect(studentDebt(s, date("2026-06-01"))).toBe(0);
  });
  test("automatic monthly payment calculation: 1 lesson/week at 100 грн equals 400 грн", () => {
    const s = student({ price: 100, weekdays: [1], payAmount: undefined });
    expect(paymentAmount(s)).toBe(400);
  });
  test("marking 2026-11-14 paid calculates next payment date as 2026-12-14", () => {
    const s = student({ payDue: "2026-11-14", paidUntil: "2026-11-14" });
    expect(nextPaymentDate(s, date("2026-11-20"))).toBe("2026-12-14");
  });
  test("addMonthsToIso calculates future payment dates correctly", () => {
    expect(addMonthsToIso("2026-06-24", 1)).toBe("2026-07-24");
    expect(addMonthsToIso("2026-06-24", 2)).toBe("2026-08-24");
  });
  test("custom nextPayDue for 2 months keeps student paid during the prepaid period", () => {
    const s = student({ payDue: "2026-06-24", nextPayDue: "2026-08-24", paidUntil: "2026-06-24" });
    expect(nextPaymentDate(s, date("2026-07-10"))).toBe("2026-08-24");
    expect(isPaymentPaid(s, date("2026-07-10"))).toBe(true);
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
