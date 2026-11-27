import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  addMonthsToIso,
  buildFinancialReport,
  buildHourlyWorkload,
  buildHourlyWorkloadMatrix,
  buildPoints,
  cancelLesson,
  createDemoStudents,
  currentDueDate,
  earnedIncome,
  isPaymentPaid,
  lessonsOnDate,
  lessonsToday,
  nextPaymentDate,
  paidForCycle,
  paymentAmount,
  rangeCount,
  rangeIncome,
  recordLesson,
  recordPayment,
  remainingPayment,
  removePaymentRecord,
  rescheduleLesson,
  restoreLesson,
  setLessonDateDone,
  studentDebt,
  sumMoney,
  todayLessonExceptions,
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

describe("Per-date lesson cancel and reschedule", () => {
  test("cancelling a lesson removes it from that date without affecting other Mondays", () => {
    const mon1 = date("2026-06-01");
    const mon2 = date("2026-06-08");
    const completed = recordLesson(student(), true, mon1);
    const cancelled = cancelLesson(completed, mon1);

    expect(lessonsOnDate([cancelled], mon1)).toHaveLength(0);
    expect(lessonsToday([cancelled], mon1)).toHaveLength(0);
    expect(lessonsOnDate([cancelled], mon2)).toHaveLength(1);
    expect(rangeCount([cancelled], date("2026-06-01"), date("2026-06-07"))).toBe(0);
    expect(rangeIncome([cancelled], date("2026-06-01"), date("2026-06-07"))).toBe(0);
    expect(earnedIncome([cancelled], mon1, mon1, mon1)).toBe(0);
  });

  test("restoring a cancelled lesson returns it to the original slot", () => {
    const mon1 = date("2026-06-01");
    const cancelled = cancelLesson(student(), mon1);
    const restored = restoreLesson(cancelled, mon1);

    expect(lessonsOnDate([restored], mon1)).toHaveLength(1);
    expect(todayLessonExceptions([restored], mon1)).toHaveLength(0);
  });

  test("rescheduling moves a lesson to the new date and time while keeping weekly recurrence", () => {
    const mon1 = date("2026-06-01");
    const wed1 = date("2026-06-03");
    const mon2 = date("2026-06-08");
    const moved = rescheduleLesson(student(), mon1, "2026-06-03", "16:30");

    expect(lessonsOnDate([moved], mon1)).toHaveLength(0);
    const wedLessons = lessonsOnDate([moved], wed1);
    expect(wedLessons).toHaveLength(1);
    expect(wedLessons[0]?.time).toBe("16:30");
    expect(wedLessons[0]?.rescheduledFrom).toBe("2026-06-01");
    expect(lessonsOnDate([moved], mon2)).toHaveLength(1);

    const completedOnWed = recordLesson(moved, true, wed1);
    expect(earnedIncome([completedOnWed], mon1, wed1, wed1)).toBe(200);
  });

  test("chained reschedules update the original date cleanly and same-day time edits omit rescheduledFrom", () => {
    const mon1 = date("2026-06-01");
    const wed1 = date("2026-06-03");
    const fri1 = date("2026-06-05");
    const movedOnce = rescheduleLesson(student(), mon1, "2026-06-03", "15:00");
    const movedTwice = rescheduleLesson(movedOnce, wed1, "2026-06-05", "18:00");

    expect(lessonsOnDate([movedTwice], wed1)).toHaveLength(0);
    const friLessons = lessonsOnDate([movedTwice], fri1);
    expect(friLessons).toHaveLength(1);
    expect(friLessons[0]?.time).toBe("18:00");
    expect(friLessons[0]?.rescheduledFrom).toBe("2026-06-01");

    const sameDayTimeOnly = rescheduleLesson(student(), mon1, "2026-06-01", "19:15");
    const monLessons = lessonsOnDate([sameDayTimeOnly], mon1);
    expect(monLessons).toHaveLength(1);
    expect(monLessons[0]?.time).toBe("19:15");
    expect(monLessons[0]?.rescheduledFrom).toBe(undefined);
  });

  test("todayLessonExceptions lists both cancelled and moved lessons for that day", () => {
    const mon1 = date("2026-06-01");
    const sCancelled = cancelLesson(student({ id: "s1", time: "10:00" }), mon1);
    const sMoved = rescheduleLesson(
      student({ id: "s2", time: "14:00" }),
      mon1,
      "2026-06-02",
      "17:00",
    );

    const exceptions = todayLessonExceptions([sCancelled, sMoved], mon1);
    expect(exceptions).toHaveLength(2);
    expect(exceptions[0]?.type).toBe("cancelled");
    expect(exceptions[0]?.student.id).toBe("s1");
    expect(exceptions[1]?.type).toBe("moved");
    expect(exceptions[1]?.student.id).toBe("s2");
    expect(exceptions[1]?.toDate).toBe("2026-06-02");
    expect(exceptions[1]?.toTime).toBe("17:00");
  });
});

describe("Partial payments, payment history, workload & financial report", () => {
  test("partial payments reduce remaining debt and mark cycle paid once full amount is reached", () => {
    const due = "2026-06-01";
    const now = date("2026-06-05");
    const base = student({ payDue: due, payAmount: 1000 });

    const part1 = recordPayment(base, 400, "2026-06-02", "Аванс", now);
    expect(paidForCycle(part1, now)).toBe(400);
    expect(remainingPayment(part1, now)).toBe(600);
    expect(isPaymentPaid(part1, now)).toBe(false);
    expect(studentDebt(part1, now)).toBe(600);
    expect(part1.paymentHistory).toHaveLength(1);

    const part2 = recordPayment(part1, 600, "2026-06-04", "Остаток", now);
    expect(paidForCycle(part2, now)).toBe(1000);
    expect(remainingPayment(part2, now)).toBe(0);
    expect(isPaymentPaid(part2, now)).toBe(true);
    expect(studentDebt(part2, now)).toBe(0);
    expect(part2.paymentHistory).toHaveLength(2);

    const removedId = part2.paymentHistory![0].id;
    const afterRemove = removePaymentRecord(part2, removedId, now);
    expect(paidForCycle(afterRemove, now)).toBe(400);
    expect(isPaymentPaid(afterRemove, now)).toBe(false);
    expect(studentDebt(afterRemove, now)).toBe(600);
  });

  test("buildHourlyWorkload aggregates lesson counts and identifies peak hour cleanly", () => {
    const s1 = student({ id: "a", time: "14:00", weekdays: [1, 3], price: 400 });
    const s2 = student({ id: "b", time: "14:30", weekdays: [1], price: 500 });
    const s3 = student({ id: "c", time: "18:00", weekdays: [2], price: 300 });
    const mon = date("2026-06-01");
    const wed = date("2026-06-03");

    const workload = buildHourlyWorkload([s1, s2, s3], mon, wed);
    expect(workload.totalLessons).toBe(4);
    expect(workload.activeDays).toBe(3);
    expect(workload.peakHour?.hour).toBe(14);
    expect(workload.peakHour?.count).toBe(3);
    expect(workload.peakHour?.income).toBe(1300);
  });

  test("buildFinancialReport separates confirmed lesson earnings from recorded payments in period", () => {
    const mon = date("2026-06-01");
    const tue = date("2026-06-02");
    let s = student({ payDue: "2026-05-20", payAmount: 1000, price: 250 });
    s = recordLesson(s, true, mon);
    s = recordPayment(s, 400, "2026-06-01", "Часть", tue);

    const report = buildFinancialReport([s], mon, date("2026-06-30"), tue);
    expect(report.totalLessons).toBe(1);
    expect(report.totalLessonsIncome).toBe(250);
    expect(report.totalPaymentsReceived).toBe(400);
    expect(report.totalDebt).toBe(600);
    expect(report.payments).toHaveLength(1);
  });

  test("createDemoStudents creates 3 active students fitting Free tier with partial payment and debt", () => {
    const demo = createDemoStudents(date("2026-06-05"));
    expect(demo).toHaveLength(3);
    expect(demo[0]?.paymentHistory?.length).toBe(1);
    expect(studentDebt(demo[2]!, date("2026-06-05"))).toBe(4800);
  });

  test("buildHourlyWorkloadMatrix maps lessons into weekday-by-hour grid matching 8..21 span", () => {
    const s1 = student({ id: "a", time: "16:00", weekdays: [1, 3, 0], price: 300 });
    const s2 = student({ id: "b", time: "17:30", weekdays: [1, 4], price: 350 });
    const s3 = student({ id: "c", time: "10:00", weekdays: [6], price: 400 });
    const mon = date("2026-06-01");
    const sun = date("2026-06-07");

    const matrix = buildHourlyWorkloadMatrix([s1, s2, s3], mon, sun, "mon");
    expect(matrix.totalLessons).toBe(6);
    expect(matrix.hours[0]).toBe(8);
    expect(matrix.hours[matrix.hours.length - 1]).toBe(21);
    assert.deepEqual(matrix.weekdays, [1, 2, 3, 4, 5, 6, 0]);
    expect(matrix.cells["1-16"]?.count).toBe(1);
    expect(matrix.cells["1-17"]?.count).toBe(1);
    expect(matrix.cells["3-16"]?.count).toBe(1);
    expect(matrix.cells["4-17"]?.count).toBe(1);
    expect(matrix.cells["6-10"]?.count).toBe(1);
    expect(matrix.cells["0-16"]?.count).toBe(1);
  });

  test("setLessonDateDone marks past week lessons without clobbering today and keeps 100% attendance at zero price", () => {
    const wed = date("2026-06-03");
    const fri = date("2026-06-05");
    const s = student({ id: "w1", price: 0, weekdays: [3, 5] });
    const markedWed = setLessonDateDone(s, "2026-06-03", true, fri);
    const pts = buildPoints([markedWed], date("2026-06-01"), date("2026-06-07"), new Set(), fri);
    const wedPt = pts.find((p) => p.date === "2026-06-03");
    const friPt = pts.find((p) => p.date === "2026-06-05");

    expect(wedPt?.entries.length).toBe(1);
    expect(wedPt?.attendance).toBe(100);
    expect(wedPt?.income).toBe(0);
    expect(friPt?.entries.length).toBe(1);
    expect(friPt?.attendance).toBe(0);
  });
});
