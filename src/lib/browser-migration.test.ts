import test from "node:test";
import assert from "node:assert/strict";
import {
  findLegacyBrowserData,
  mergeCalendarNotes,
  mergeStudentLists,
  shouldPushLocalOverRemote,
} from "./browser-migration";
import type { Student } from "./tutor-data";

function makeMemoryStorage(initial: Record<string, string>) {
  return {
    getItem(key: string) {
      return Object.prototype.hasOwnProperty.call(initial, key) ? initial[key] : null;
    },
  };
}

const sampleStudent: Student = {
  id: "s-1",
  name: "Мария",
  age: 14,
  level: "B1",
  price: 500,
  time: "15:00",
  note: "",
  homework: "",
  submitted: false,
  done: false,
};

test("shouldPushLocalOverRemote pushes local students when remote is missing or empty", () => {
  assert.equal(shouldPushLocalOverRemote([sampleStudent], null), true);
  assert.equal(shouldPushLocalOverRemote([sampleStudent], undefined), true);
  assert.equal(shouldPushLocalOverRemote([sampleStudent], []), true);
  assert.equal(shouldPushLocalOverRemote([sampleStudent], [sampleStudent]), false);
  assert.equal(shouldPushLocalOverRemote([], null), false);
});

test("mergeStudentLists combines lists without duplicating existing student ids", () => {
  const second: Student = { ...sampleStudent, id: "s-2", name: "Иван" };
  const merged = mergeStudentLists([sampleStudent], [sampleStudent, second]);
  assert.equal(merged.length, 2);
  assert.deepEqual(
    merged.map((s) => s.id),
    ["s-1", "s-2"],
  );
});

test("mergeCalendarNotes keeps primary values and adds missing secondary dates", () => {
  const merged = mergeCalendarNotes(
    { "2026-12-01": "Primary note" },
    { "2026-12-01": "Old note", "2026-12-02": "Extra note" },
  );
  assert.deepEqual(merged, {
    "2026-12-01": "Primary note",
    "2026-12-02": "Extra note",
  });
});

test("findLegacyBrowserData extracts students, notes, and profile only for the matching email", () => {
  const storage = makeMemoryStorage({
    "digital-tutor.mock-accounts": JSON.stringify({
      "tutor@example.com": { id: "local-123", email: "tutor@example.com" },
    }),
    "digital-tutor.mock-db": JSON.stringify({
      profiles: {
        "local-123": {
          profile: { fullName: "Анна Иванова", subject: "Английский" },
        },
      },
      user_data: {
        "local-123::tutorflow.students.v2": {
          user_id: "local-123",
          key: "tutorflow.students.v2",
          value: [sampleStudent],
        },
        "local-123::tutorflow.calendar": {
          user_id: "local-123",
          key: "tutorflow.calendar",
          value: { "2026-12-01": "Проверить тест" },
        },
      },
    }),
  });

  const ownData = findLegacyBrowserData(storage, "Tutor@Example.com", "uuid-cloud-1");
  assert.ok(ownData);
  assert.equal(ownData.students.length, 1);
  assert.equal(ownData.students[0].name, "Мария");
  assert.deepEqual(ownData.calendarNotes, { "2026-12-01": "Проверить тест" });
  assert.equal(ownData.profile?.fullName, "Анна Иванова");

  const otherData = findLegacyBrowserData(storage, "other@example.com", "uuid-cloud-2");
  assert.equal(otherData, null);
});
