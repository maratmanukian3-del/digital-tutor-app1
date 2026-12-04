import assert from "node:assert/strict";
import test from "node:test";
import { FAQ } from "./faq";
import type { Language } from "./app-settings";

const ALL_LANGS: Language[] = ["ru", "uk", "en", "zh", "fr", "es", "de"];

test("FAQ covers all 6 feature categories and 12 questions across all 7 languages", () => {
  for (const lang of ALL_LANGS) {
    const groups = FAQ[lang];
    assert.equal(groups.length, 6, `${lang} should have 6 FAQ groups`);
    const items = groups.flatMap((g) => g.items);
    assert.equal(items.length, 12, `${lang} should have 12 FAQ items`);
    for (const item of items) {
      assert.ok(item.q.trim().length > 8, `${lang} question too short`);
      assert.ok(item.a.trim().length > 60, `${lang} answer too short`);
    }
  }
});
