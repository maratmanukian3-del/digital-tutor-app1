import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { detectDeviceLanguage, resolveInitialGuestLanguage } from "./device-language";
import { addEmailToList, removeEmailFromList } from "./remembered-accounts";

describe("Device language auto-detection", () => {
  test("detects each supported language from browser locale tags", () => {
    assert.equal(detectDeviceLanguage(["ru-RU"]), "ru");
    assert.equal(detectDeviceLanguage(["uk-UA"]), "uk");
    assert.equal(detectDeviceLanguage(["en-US"]), "en");
    assert.equal(detectDeviceLanguage(["zh-CN"]), "zh");
    assert.equal(detectDeviceLanguage(["zh-Hant-TW"]), "zh");
    assert.equal(detectDeviceLanguage(["fr-FR"]), "fr");
    assert.equal(detectDeviceLanguage(["es-419"]), "es");
    assert.equal(detectDeviceLanguage(["de-AT"]), "de");
  });

  test("falls back to English when device language is unsupported or missing", () => {
    assert.equal(detectDeviceLanguage(["ja-JP"]), "en");
    assert.equal(detectDeviceLanguage(["pl-PL", "ko-KR"]), "en");
    assert.equal(detectDeviceLanguage([]), "en");
  });

  test("picks the first supported language in navigator preference order", () => {
    assert.equal(detectDeviceLanguage(["ja-JP", "uk-UA", "ru-RU"]), "uk");
  });

  test("resolves initial guest language from preferred choice or device locale", () => {
    assert.equal(
      resolveInitialGuestLanguage({
        hasSavedGuestSettings: false,
        preferredLang: null,
        navigatorLocales: ["ru-RU"],
      }),
      "ru",
    );
    assert.equal(
      resolveInitialGuestLanguage({
        hasSavedGuestSettings: false,
        preferredLang: null,
        navigatorLocales: ["it-IT"],
      }),
      "en",
    );
    assert.equal(
      resolveInitialGuestLanguage({
        hasSavedGuestSettings: false,
        preferredLang: "de",
        navigatorLocales: ["ru-RU"],
      }),
      "de",
    );
    assert.equal(
      resolveInitialGuestLanguage({
        hasSavedGuestSettings: true,
        preferredLang: "de",
        navigatorLocales: ["ru-RU"],
      }),
      null,
    );
  });
});

describe("Remembered device emails", () => {
  test("deduplicates, normalizes case, and caps list at 5 accounts", () => {
    let list: string[] = [];
    list = addEmailToList(list, "One@Test.com");
    list = addEmailToList(list, "two@test.com");
    list = addEmailToList(list, "one@test.com");
    assert.deepEqual(list, ["one@test.com", "two@test.com"]);

    for (let i = 3; i <= 7; i++) {
      list = addEmailToList(list, `u${i}@test.com`);
    }
    assert.equal(list.length, 5);
    assert.equal(list[0], "u7@test.com");

    list = removeEmailFromList(list, "U7@test.com");
    assert.equal(list.includes("u7@test.com"), false);
  });
});
