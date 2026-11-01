import { describe, expect, test } from "bun:test";
import { buildPoints, currentDueDate, isPaymentPaid, paymentAmount, rangeIncome, type Student } from "./tutor-data";

const student = (patch: Partial<Student> = {}): Student => ({
  id: "s1", name: "Тест", age: 12, level: "", price: 200, time: "12:00",
  note: "", homework: "", submitted: false, done: false, weekdays: [1], ...patch,
});
const date = (value: string) => new Date(`${value}T12:00:00`);

describe("Financial regression rules", () => {
  test("an unmarked past lesson does not earn 200", () => {
    expect(buildPoints([student()], date("2026-06-01"), date("2026-06-01"), new Set(), date("2026-06-02"))[0]?.income).toBe(0);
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
    expect(rangeIncome([student({ since: "2026-06-02" })], date("2026-06-01"), date("2026-06-01"))).toBe(0);
  });
});