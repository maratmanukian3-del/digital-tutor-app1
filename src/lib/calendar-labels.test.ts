import { test } from "node:test";
import assert from "node:assert/strict";
import { calendarLabels } from "./calendar-labels";

for (const [language, january, monday] of [
  ["ru", "январь", "пн"],
  ["uk", "січень", "пн"],
  ["en", "January", "Mon"],
  ["zh", "一月", "周一"],
  ["fr", "janvier", "lun."],
  ["es", "enero", "lun"],
  ["de", "Januar", "Mo"],
]) {
  test(`calendar supports ${language} with twelve months and Monday-first weekdays`, () => {
    const labels = calendarLabels(language);
    assert.equal(labels.months.length, 12);
    assert.equal(labels.weekdays.length, 7);
    assert.equal(labels.months[0], january);
    assert.equal(labels.weekdays[0], monday);
  });
}

test("unknown calendar language falls back safely to English", () => {
  assert.deepEqual(calendarLabels("unknown"), calendarLabels("en"));
});
