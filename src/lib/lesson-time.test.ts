import assert from "node:assert/strict";
import { describe, test } from "node:test";

import {
  findDateConflictsForLesson,
  findRecurringConflictsForStudent,
  formatTimeInterval,
  intervalsOverlap,
  normalizeDurationMin,
  studentHasCustomDayTimes,
  studentTimeForWeekday,
} from "./lesson-time";

describe("Lesson duration, per-day times, and conflict detection", () => {
  test("normalizeDurationMin defaults invalid values to 60 and clamps range 15..300", () => {
    assert.equal(normalizeDurationMin(undefined), 60);
    assert.equal(normalizeDurationMin(0), 60);
    assert.equal(normalizeDurationMin(-20), 60);
    assert.equal(normalizeDurationMin(10), 15);
    assert.equal(normalizeDurationMin(45), 45);
    assert.equal(normalizeDurationMin(90), 90);
    assert.equal(normalizeDurationMin(400), 300);
  });

  test("formatTimeInterval calculates start-end range across arbitrary durations", () => {
    assert.equal(formatTimeInterval("16:30", 60), "16:30–17:30");
    assert.equal(formatTimeInterval("16:30", 45), "16:30–17:15");
    assert.equal(formatTimeInterval("11:00", 90), "11:00–12:30");
    assert.equal(formatTimeInterval("23:30", 60), "23:30–00:30");
  });

  test("studentTimeForWeekday respects per-weekday overrides and falls back to default time", () => {
    const s = {
      time: "16:30",
      weekdays: [1, 6],
      dayTimes: { 6: "11:00" },
    };
    assert.equal(studentTimeForWeekday(s, 1), "16:30");
    assert.equal(studentTimeForWeekday(s, 6), "11:00");
    assert.equal(studentHasCustomDayTimes(s), true);
    assert.equal(
      studentHasCustomDayTimes({ time: "16:30", weekdays: [1, 6], dayTimes: { 6: "16:30" } }),
      false,
    );
  });

  test("intervalsOverlap detects partial overlaps while allowing back-to-back lessons", () => {
    // 16:30–17:15 (990..1035) vs 17:15–18:00 (1035..1080) -> back-to-back is allowed
    assert.equal(intervalsOverlap(990, 45, 1035, 45), false);
    // 16:30–17:30 (990..1050) vs 17:00–18:00 (1020..1080) -> overlaps
    assert.equal(intervalsOverlap(990, 60, 1020, 60), true);
    // 16:00–17:30 (960..1050) wraps 16:30–17:15 -> overlaps
    assert.equal(intervalsOverlap(960, 90, 990, 45), true);
  });

  test("findRecurringConflictsForStudent checks custom dayTimes and ignores self", () => {
    const alice = {
      id: "alice",
      name: "Алина",
      time: "16:30",
      durationMin: 45,
      weekdays: [1, 6],
      dayTimes: { 6: "11:00" },
    };
    const mark = {
      id: "mark",
      name: "Марк",
      time: "17:00",
      durationMin: 60,
      weekdays: [1, 6],
      dayTimes: { 6: "11:30" },
    };
    const backToBack = {
      id: "katya",
      name: "Катя",
      time: "17:15",
      durationMin: 45,
      weekdays: [1],
    };

    const conflicts = findRecurringConflictsForStudent(alice, [alice, mark, backToBack]);
    // Alice Mon 16:30–17:15 overlaps Mark Mon 17:00–18:00; Sat 11:00–11:45 overlaps Mark Sat 11:30–12:30
    // Katya starts right when Alice ends (17:15) -> NO conflict
    assert.equal(conflicts.length, 2);
    assert.equal(conflicts[0].weekday, 1);
    assert.equal(conflicts[0].otherName, "Марк");
    assert.equal(conflicts[1].weekday, 6);
    assert.equal(conflicts[1].otherRange, "11:30–12:30");
  });

  test("findDateConflictsForLesson detects collisions on target reschedule date", () => {
    const conflicts = findDateConflictsForLesson({
      studentId: "alice",
      targetTime: "15:30",
      durationMin: 60,
      dayLessons: [
        { id: "alice", name: "Алина", time: "14:00", durationMin: 45 },
        { id: "ivan", name: "Иван", time: "15:00", durationMin: 45 }, // 15:00–15:45 overlaps 15:30–16:30
        { id: "olga", name: "Ольга", time: "16:30", durationMin: 60 }, // back-to-back OK
      ],
    });
    assert.equal(conflicts.length, 1);
    assert.equal(conflicts[0].otherName, "Иван");
    assert.equal(conflicts[0].otherRange, "15:00–15:45");
  });
});
