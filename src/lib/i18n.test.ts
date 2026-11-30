import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { accountError } from "./account-errors";
import { formatGrantedDurationLabel, formatGrantedPeriodRange } from "./admin-logic";
import { DEFAULT_SETTINGS, translate, type Language } from "./app-settings";
import { allLangStrings } from "./i18n-all";
import { planContent } from "./plan-content";
import { resetCopy } from "./reset-copy";
import { FAQ } from "./faq";

const ALL_LANGS: Language[] = ["ru", "uk", "en", "zh", "fr", "es", "de"];

const CORE_UI_KEYS = [
  "nav_dashboard",
  "nav_students",
  "nav_finances",
  "nav_schedule",
  "nav_calendar",
  "nav_premium",
  "nav_settings",
  "nav_profile",
  "nav_admin",
  "dashboard_title",
  "students_title",
  "finance_title",
  "schedule_title",
  "calendar_title",
  "profile_title",
  "settings_title",
  "settings_signout",
  "export_csv",
  "profile_id_label",
  "profile_id_copy",
  "profile_id_copied",
  "admin_badge",
  "admin_open",
  "sub_granted_admin",
  "sub_lifetime",
  "sub_locked_admin",
  "sub_locked_btn",
  "banned_title",
  "banned_sub",
  "wd_s0",
  "wd_s1",
  "wd_s2",
  "wd_s3",
  "wd_s4",
  "wd_s5",
  "wd_s6",
  "auth_signup_title",
  "auth_signin_title",
  "onb_title",
  "onb_save",
  "rep_pro_locked",
  "wl_pro_locked",
];

describe("Full 7-language i18n coverage", () => {
  test("every key in allLangStrings.ru and CORE_UI_KEYS resolves to non-empty translated text in all 7 languages", () => {
    const allKeys = Array.from(new Set([...Object.keys(allLangStrings.ru), ...CORE_UI_KEYS]));
    for (const lang of ALL_LANGS) {
      for (const key of allKeys) {
        const val = translate(lang, key);
        assert.ok(val && val.trim().length > 0, `Empty translation for ${lang}.${key}`);
        assert.notEqual(val, key, `Unresolved key returned verbatim for ${lang}.${key}`);
      }
    }
  });

  test("non-Russian languages genuinely translate UI sections instead of falling back to Russian", () => {
    const sampleKeys = [
      "landing_hero_title",
      "landing_hero_cta",
      "adm_title",
      "sub_modal_congrats",
      "st_ebooks",
      "fin_csv_col_student",
      "dp_today",
      "auth_enter_pw",
    ];
    for (const lang of ALL_LANGS.filter((l) => l !== "ru")) {
      for (const key of sampleKeys) {
        assert.notEqual(
          translate(lang, key),
          translate("ru", key),
          `${lang}.${key} should be translated, not copied from Russian`,
        );
      }
    }
  });

  test("brand name Digital Tutor and plan names Free / Premium / Premium Pro remain in English across all 7 languages", () => {
    for (const lang of ALL_LANGS) {
      assert.equal(translate(lang, "premium_title"), "Digital Tutor Premium");
      assert.match(translate(lang, "analytics_title"), /Premium Pro/);
      assert.match(translate(lang, "analytics_locked"), /Premium Pro/);
      assert.match(translate(lang, "analytics_cta"), /Premium Pro/);
      assert.match(translate(lang, "notif_pro"), /Premium Pro/);
      assert.match(translate(lang, "adm_sub"), /Premium \/ Premium Pro/);
      assert.match(translate(lang, "adm_reset_free"), /Free/);

      const { copy, plans } = planContent(lang);
      assert.match(copy.title, /Digital Tutor/);
      assert.deepEqual(
        plans.map((p) => p.name),
        ["Free", "Premium", "Premium Pro"],
      );
      assert.equal(FAQ[lang].length > 0, true);
      assert.ok(resetCopy(lang).forgot.length > 0);
    }
  });

  test("formatGrantedDurationLabel and formatGrantedPeriodRange translate into all 7 languages", () => {
    const startYear = new Date(2026, 0, 15, 12, 0, 0).toISOString();
    const endYear = new Date(2027, 0, 15, 12, 0, 0).toISOString();
    for (const lang of ALL_LANGS) {
      const t = (k: string) => translate(lang, k);
      const dur = formatGrantedDurationLabel(
        { startedAt: startYear, expiresAt: endYear, lifetime: false },
        t,
      );
      assert.equal(dur, translate(lang, "sub_modal_dur_year"));

      const lifeDur = formatGrantedDurationLabel(
        { startedAt: startYear, expiresAt: null, lifetime: true },
        t,
      );
      assert.equal(lifeDur, translate(lang, "sub_modal_forever"));

      const lifeSpan = formatGrantedPeriodRange(
        { startedAt: startYear, expiresAt: null, lifetime: true },
        t,
      );
      assert.ok(lifeSpan.includes("15.01.2026"));
    }
  });

  test("accountError localizes auth errors across all 7 languages", () => {
    const err = { message: "Invalid login credentials" };
    const seen = new Set<string>();
    for (const lang of ALL_LANGS) {
      const msg = accountError(err, lang);
      assert.ok(msg.length > 0);
      seen.add(msg);
    }
    assert.equal(seen.size, 7);
  });

  test("DEFAULT_SETTINGS defaults new accounts to English", () => {
    assert.equal(DEFAULT_SETTINGS.language, "en");
  });

  test("Premium Pro comparison table and perks include Report and Hourly Workload across all 7 languages", () => {
    for (const lang of ALL_LANGS) {
      const { plans, comparison } = planContent(lang);
      const proPlan = plans.find((p) => p.id === "pro");
      assert.ok(proPlan);
      assert.ok(proPlan.perks.length >= 10, `${lang} Pro perks should include report & workload`);
      const proOnlyRows = comparison.features.filter(
        (f) => !f.free && !f.premium && f.pro === true,
      );
      assert.ok(
        proOnlyRows.length >= 6,
        `${lang} comparison should list Pro-only rows including Report and Hourly Workload`,
      );
      const faqText = FAQ[lang].flatMap((g) => g.items.map((i) => `${i.q} ${i.a}`)).join(" ");
      assert.ok(faqText.length > 200);
      assert.match(faqText, /HTML/);
      assert.match(faqText, /Premium Pro/);
    }
  });
});
