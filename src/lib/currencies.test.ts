import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  CURRENCIES,
  CURRENCY_SYMBOL,
  currencyName,
  currencySymbol,
  isCurrencyCode,
  resolveCurrencyCode,
  type CurrencyLang,
} from "./currencies";

const ALL_LANGS: CurrencyLang[] = ["ru", "uk", "en", "zh", "fr", "es", "de"];

describe("Expanded currencies catalog", () => {
  test("preserves UAH, USD, EUR and adds popular tutoring market currencies", () => {
    const codes = CURRENCIES.map((c) => c.code);
    for (const expected of [
      "UAH",
      "USD",
      "EUR",
      "GBP",
      "PLN",
      "KZT",
      "CAD",
      "AUD",
      "CHF",
      "CNY",
      "JPY",
      "KRW",
      "INR",
      "SGD",
      "TRY",
      "BRL",
    ]) {
      assert.ok(codes.includes(expected as never), `Missing currency ${expected}`);
    }
    assert.equal(CURRENCY_SYMBOL.UAH, "₴");
    assert.equal(CURRENCY_SYMBOL.USD, "$");
    assert.equal(CURRENCY_SYMBOL.EUR, "€");
    assert.equal(CURRENCY_SYMBOL.GBP, "£");
    assert.equal(CURRENCY_SYMBOL.PLN, "zł");
    assert.equal(CURRENCY_SYMBOL.KZT, "₸");
    assert.equal(CURRENCY_SYMBOL.KRW, "₩");
    assert.equal(CURRENCY_SYMBOL.INR, "₹");
  });

  test("every currency has unique code, non-empty symbol, and localized names in all 7 languages", () => {
    const seen = new Set<string>();
    for (const item of CURRENCIES) {
      assert.equal(seen.has(item.code), false, `Duplicate currency ${item.code}`);
      seen.add(item.code);
      assert.ok(item.symbol.trim().length > 0);
      for (const lang of ALL_LANGS) {
        const name = currencyName(item.code, lang);
        assert.ok(name.trim().length > 0, `Empty name for ${item.code} in ${lang}`);
      }
    }
  });

  test("isCurrencyCode, resolveCurrencyCode, and currencySymbol handle valid and unknown inputs safely", () => {
    assert.equal(isCurrencyCode("GBP"), true);
    assert.equal(isCurrencyCode("XYZ"), false);
    assert.equal(resolveCurrencyCode("gbp"), "GBP");
    assert.equal(resolveCurrencyCode("unknown", "USD"), "USD");
    assert.equal(currencySymbol("JPY"), "¥");
    assert.equal(currencySymbol("CNY"), "CN¥");
    assert.equal(currencySymbol(undefined), "₴");
  });
});
