import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  addMonthsToIso,
  buildFinancialReport,
  buildHourlyWorkload,
  buildHourlyWorkloadMatrix,
  buildPayAmountPatch,
  buildPayDuePatch,
  buildPoints,
  cancelLesson,
  clearStudentFinances,
  clearStudentPaymentHistory,
  createDemoStudents,
  currentDueDate,
  daysBetweenIso,
  earnedIncome,
  filterStudentPayments,
  isPaymentPaid,
  lessonsOnDate,
  lessonsToday,
  loadScopedStudents,
  nextPaymentDate,
  paidForCycle,
  paymentAmount,
  paymentCycleSummary,
  rangeCount,
  rangeIncome,
  recordLesson,
  recordPayment,
  remainingPayment,
  removePaymentRecord,
  rescheduleLesson,
  resetStudentCurrentPayment,
  restoreLesson,
  setLessonDateDone,
  studentDebt,
  studentsStorageKey,
  sumMoney,
  todayLessonExceptions,
  updatePaymentRecord,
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

  test("per-weekday dayTimes resolves distinct times by weekday and preserves durationMin", () => {
    const mon = date("2026-06-01");
    const sat = date("2026-06-06");
    const s = student({
      id: "multi",
      time: "16:30",
      durationMin: 45,
      weekdays: [1, 6],
      dayTimes: { 6: "11:00" },
    });

    const monLessons = lessonsOnDate([s], mon);
    const satLessons = lessonsOnDate([s], sat);
    expect(monLessons).toHaveLength(1);
    expect(monLessons[0]?.time).toBe("16:30");
    expect(monLessons[0]?.durationMin).toBe(45);

    expect(satLessons).toHaveLength(1);
    expect(satLessons[0]?.time).toBe("11:00");
    expect(satLessons[0]?.durationMin).toBe(45);

    const movedSat = rescheduleLesson(s, sat, "2026-06-06", "13:00");
    expect(lessonsOnDate([movedSat], sat)[0]?.time).toBe("13:00");
    const backToSatTime = rescheduleLesson(movedSat, sat, "2026-06-06", "11:00");
    expect(Object.keys(backToSatTime.rescheduledLessons ?? {}).length).toBe(0);
    expect(lessonsOnDate([backToSatTime], sat)[0]?.time).toBe("11:00");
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
    expect(afterRemove.paymentHistory).toHaveLength(1);
    expect(paidForCycle(afterRemove, now)).toBe(1000);
    expect(isPaymentPaid(afterRemove, now)).toBe(true);
    expect(studentDebt(afterRemove, now)).toBe(0);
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

  test("paymentCycleSummary computes daysUntilNext, daysOverdue, progress, and debt cleanly", () => {
    const paidStudent = student({
      payDue: "2026-11-14",
      paidUntil: "2026-11-14",
      nextPayDue: "2026-12-14",
      payAmount: 2800,
      paymentHistory: [{ id: "p1", date: "2026-11-14", amount: 2800, cycleDue: "2026-11-14" }],
    });
    const paidSummary = paymentCycleSummary(paidStudent, date("2026-11-28"));
    expect(paidSummary.status).toBe("paid");
    expect(paidSummary.daysUntilNext).toBe(16);
    expect(paidSummary.daysOverdue).toBe(0);
    expect(paidSummary.debt).toBe(0);
    expect(paidSummary.progressPct).toBe(100);
    expect(paidSummary.totalPaidAllTime).toBe(2800);

    // On exact renewal day 2026-12-14, new period starts as due_today with 0 overdue debt
    const renewalSummary = paymentCycleSummary(paidStudent, date("2026-12-14"));
    expect(renewalSummary.status).toBe("due_today");
    expect(renewalSummary.paid).toBe(false);
    expect(renewalSummary.overdue).toBe(false);
    expect(renewalSummary.debt).toBe(0);
    expect(renewalSummary.remaining).toBe(2800);

    // Recording new payment on 2026-12-15 advances nextDate to 2027-01-14
    const renewed = recordPayment(paidStudent, 2800, "2026-12-15", "Декабрь", date("2026-12-15"));
    expect(nextPaymentDate(renewed, date("2026-12-15"))).toBe("2027-01-14");
    expect(paymentCycleSummary(renewed, date("2026-12-15")).daysUntilNext).toBe(30);
    expect(paymentCycleSummary(renewed, date("2026-12-15")).totalPaidAllTime).toBe(5600);
  });

  test("buildPayDuePatch and buildPayAmountPatch preserve payments and recalculate status automatically", () => {
    const now = date("2026-11-28");
    const s1 = recordPayment(student({ payAmount: 2400 }), 900, "2026-11-13", "Аванс", now);
    // Changing due date from 2026-11-13 to 2026-11-01 preserves the 900 payment in the active period
    const withNewDue = { ...s1, ...buildPayDuePatch(s1, "2026-11-01", now) };
    const sSummary = paymentCycleSummary(withNewDue, now);
    expect(sSummary.paidInCycle).toBe(900);
    expect(sSummary.remaining).toBe(1500);
    expect(sSummary.debt).toBe(1500);
    expect(sSummary.status).toBe("partial");
    expect(sSummary.daysOverdue).toBe(27);

    // Adjusting monthly fee down to 900 automatically marks student paid
    const lowered = { ...withNewDue, ...buildPayAmountPatch(withNewDue, 900, now) };
    expect(paymentCycleSummary(lowered, now).status).toBe("paid");
    expect(paymentCycleSummary(lowered, now).debt).toBe(0);

    // Adjusting fee up to 3000 reverts paidUntil back to partial
    const raised = { ...lowered, ...buildPayAmountPatch(lowered, 3000, now) };
    expect(paymentCycleSummary(raised, now).status).toBe("partial");
    expect(paymentCycleSummary(raised, now).debt).toBe(2100);
    expect(daysBetweenIso("2026-11-28", "2026-12-01")).toBe(3);
  });

  test("filterStudentPayments filters per-student history by all, this_month, last_month, and custom periods", () => {
    const now = date("2026-11-28");
    const s = student({
      paymentHistory: [
        { id: "p1", date: "2026-10-10", amount: 1200, note: "Октябрь" },
        { id: "p2", date: "2026-11-05", amount: 1000, note: "Аванс" },
        { id: "p3", date: "2026-11-20", amount: 1400, note: "Остаток" },
      ],
    });

    const all = filterStudentPayments(s, "all", "", "", now);
    expect(all.records).toHaveLength(3);
    expect(all.totalAmount).toBe(3600);
    expect(all.records[0]?.id).toBe("p3");

    const thisMonth = filterStudentPayments(s, "this_month", "", "", now);
    expect(thisMonth.records).toHaveLength(2);
    expect(thisMonth.totalAmount).toBe(2400);

    const lastMonth = filterStudentPayments(s, "last_month", "", "", now);
    expect(lastMonth.records).toHaveLength(1);
    expect(lastMonth.totalAmount).toBe(1200);

    const custom = filterStudentPayments(s, "custom", "2026-11-10", "2026-11-01", now);
    expect(custom.records).toHaveLength(1);
    expect(custom.records[0]?.id).toBe("p2");
    expect(custom.totalAmount).toBe(1000);
  });

  test("studentsStorageKey isolates accounts and loadScopedStudents defaults to empty for fresh accounts", () => {
    const keyA = studentsStorageKey("user-a");
    const keyB = studentsStorageKey("user-b");
    const keyGuest = studentsStorageKey(null);
    assert.notEqual(keyA, keyB);
    assert.notEqual(keyA, keyGuest);

    assert.deepEqual(loadScopedStudents(null, "2026-11-29"), []);
    assert.deepEqual(loadScopedStudents("not-json", "2026-11-29"), []);
    assert.deepEqual(loadScopedStudents("{}", "2026-11-29"), []);

    const saved = JSON.stringify([student({ id: "s1", price: 500, done: false })]);
    const loaded = loadScopedStudents(saved, "2026-11-29");
    expect(loaded).toHaveLength(1);
    expect(loaded[0]?.done).toBe(false);
  });

  test("updatePaymentRecord changes an accidental 2000 payment to 1500 and back to 2000 accurately", () => {
    const now = date("2026-11-29");
    const due = "2026-11-29";
    const s0 = student({ payDue: due, payAmount: 2000 });
    const recorded = recordPayment(s0, 2000, "2026-11-29", "Ошибочная сумма", now);
    const payId = recorded.paymentHistory![0].id;

    expect(isPaymentPaid(recorded, now)).toBe(true);
    expect(paidForCycle(recorded, now)).toBe(2000);
    expect(remainingPayment(recorded, now)).toBe(0);

    // Edit 2000 -> 1500
    const editedDown = updatePaymentRecord(
      recorded,
      payId,
      { amount: 1500, date: "2026-11-28", note: "Частичная оплата" },
      now,
    );
    expect(paidForCycle(editedDown, now)).toBe(1500);
    expect(remainingPayment(editedDown, now)).toBe(500);
    expect(isPaymentPaid(editedDown, now)).toBe(false);
    expect(editedDown.paidUntil).toBe(undefined);
    expect(editedDown.paymentHistory![0]?.date).toBe("2026-11-28");
    expect(editedDown.paymentHistory![0]?.note).toBe("Частичная оплата");

    // Invalid <= 0 edit is ignored safely
    const ignored = updatePaymentRecord(editedDown, payId, { amount: 0 }, now);
    expect(paidForCycle(ignored, now)).toBe(1500);

    // Edit 1500 -> 2000 marks period paid again
    const editedUp = updatePaymentRecord(editedDown, payId, { amount: 2000 }, now);
    expect(paidForCycle(editedUp, now)).toBe(2000);
    expect(remainingPayment(editedUp, now)).toBe(0);
    expect(isPaymentPaid(editedUp, now)).toBe(true);
    expect(editedUp.paidUntil).toBe(due);
  });

  test("clearStudentPaymentHistory clears the history list without deleting current payment status", () => {
    const now = date("2026-11-29");
    const due = "2026-11-29";

    // Full paid student: clearing history keeps paid status & 0 debt
    const fullPaid = recordPayment(student({ payDue: due, payAmount: 2000 }), 2000, due, "", now);
    const fullClearedHist = clearStudentPaymentHistory(fullPaid, now);
    expect(fullClearedHist.paymentHistory).toHaveLength(0);
    expect(isPaymentPaid(fullClearedHist, now)).toBe(true);
    expect(paidForCycle(fullClearedHist, now)).toBe(2000);
    expect(remainingPayment(fullClearedHist, now)).toBe(0);

    // Partial paid student: clearing history preserves 1500 paid in cycle, then clearAllFinances wipes all
    const partialPaid = recordPayment(
      student({ payDue: due, payAmount: 2000 }),
      1500,
      due,
      "",
      now,
    );
    const partialClearedHist = clearStudentPaymentHistory(partialPaid, now);
    expect(partialClearedHist.paymentHistory).toHaveLength(0);
    expect(paidForCycle(partialClearedHist, now)).toBe(1500);
    expect(remainingPayment(partialClearedHist, now)).toBe(500);

    const completelyCleared = clearStudentFinances(partialClearedHist);
    expect(paidForCycle(completelyCleared, now)).toBe(0);
    expect(completelyCleared.cyclePaidCarry).toBe(undefined);
  });

  test("resetStudentCurrentPayment removes full or partial current payment so a new amount can be recorded", () => {
    const now = date("2026-11-29");
    const due = "2026-11-29";
    const priorEntry = {
      id: "old-1",
      date: "2026-10-29",
      amount: 2000,
      cycleDue: "2026-10-29",
    };

    const s0 = student({
      payDue: due,
      payAmount: 2000,
      paymentHistory: [priorEntry],
    });

    // Accidental full 2000 payment recorded
    const withAccidentalFull = recordPayment(s0, 2000, due, "", now);
    expect(isPaymentPaid(withAccidentalFull, now)).toBe(true);
    expect(paidForCycle(withAccidentalFull, now)).toBe(2000);

    // Clear current period payment cleanly without erasing tariff or prior month history
    const clearedFull = resetStudentCurrentPayment(withAccidentalFull, now);
    expect(isPaymentPaid(clearedFull, now)).toBe(false);
    expect(paidForCycle(clearedFull, now)).toBe(0);
    expect(remainingPayment(clearedFull, now)).toBe(2000);
    expect(clearedFull.paidUntil).toBe(undefined);
    expect(clearedFull.payAmount).toBe(2000);
    expect(clearedFull.payDue).toBe(due);
    expect(clearedFull.paymentHistory).toHaveLength(1);
    expect(clearedFull.paymentHistory![0]?.id).toBe("old-1");

    // Re-record corrected partial 1500 payment
    const reRecorded = recordPayment(clearedFull, 1500, due, "", now);
    expect(paidForCycle(reRecorded, now)).toBe(1500);
    expect(remainingPayment(reRecorded, now)).toBe(500);
    expect(isPaymentPaid(reRecorded, now)).toBe(false);

    // Also clears partial carry if history was cleared earlier
    const withCarry = clearStudentPaymentHistory(reRecorded, now);
    expect(paidForCycle(withCarry, now)).toBe(1500);
    const clearedCarry = resetStudentCurrentPayment(withCarry, now);
    expect(paidForCycle(clearedCarry, now)).toBe(0);
    expect(clearedCarry.cyclePaidCarry).toBe(undefined);
  });

  test("removePaymentRecord removes only the history row while keeping full or partial current payment intact", () => {
    const now = date("2026-11-30");
    const due = "2026-11-30";

    // Partial payment: deleting single record from History keeps 1500 paid & 500 remaining
    const partial = recordPayment(student({ payDue: due, payAmount: 2000 }), 1500, due, "", now);
    const partialId = partial.paymentHistory![0].id;
    const partialAfterDelete = removePaymentRecord(partial, partialId, now);
    expect(partialAfterDelete.paymentHistory).toHaveLength(0);
    expect(paidForCycle(partialAfterDelete, now)).toBe(1500);
    expect(remainingPayment(partialAfterDelete, now)).toBe(500);
    expect(isPaymentPaid(partialAfterDelete, now)).toBe(false);

    // Full payment: deleting single record from History keeps paid status & 0 debt
    const full = recordPayment(student({ payDue: due, payAmount: 2000 }), 2000, due, "", now);
    const fullId = full.paymentHistory![0].id;
    const fullAfterDelete = removePaymentRecord(full, fullId, now);
    expect(fullAfterDelete.paymentHistory).toHaveLength(0);
    expect(paidForCycle(fullAfterDelete, now)).toBe(2000);
    expect(remainingPayment(fullAfterDelete, now)).toBe(0);
    expect(isPaymentPaid(fullAfterDelete, now)).toBe(true);

    // And "Убрать оплату" on the main card still wipes the carried payment cleanly to 0
    const wipedFromCard = resetStudentCurrentPayment(fullAfterDelete, now);
    expect(paidForCycle(wipedFromCard, now)).toBe(0);
    expect(isPaymentPaid(wipedFromCard, now)).toBe(false);
    expect(remainingPayment(wipedFromCard, now)).toBe(2000);
  });
});
