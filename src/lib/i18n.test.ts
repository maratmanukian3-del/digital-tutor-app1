import fs from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { accountError } from "./account-errors";
import {
  formatAdminAuditDetail,
  formatGrantedDurationLabel,
  formatGrantedPeriodRange,
} from "./admin-logic";
import { appSyncCopy } from "./app-sync-copy";
import { DEFAULT_SETTINGS, translate, type Language } from "./app-settings";
import { financeCopy } from "./finance-copy";
import { allLangStrings } from "./i18n-all";
import { planContent } from "./plan-content";
import { resetAccountCopy } from "./reset-account-copy";
import { resetCopy } from "./reset-copy";
import { FAQ } from "./faq";
import { LANDING_FAQ_COPY, LANDING_SEO, PREMIUM_SEO } from "./seo";

const ALL_LANGS: Language[] = ["ru", "uk", "en", "zh", "fr", "es", "de"];

function collectStaticTranslationKeys(rootDir: string): string[] {
  const keys = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (
        (fullPath.endsWith(".ts") || fullPath.endsWith(".tsx")) &&
        !fullPath.endsWith(".test.ts")
      ) {
        const content = fs.readFileSync(fullPath, "utf8");
        for (const match of content.matchAll(/\bt\(\s*["']([a-zA-Z0-9_]+)["']\s*\)/g)) {
          keys.add(match[1]);
        }
      }
    }
  };
  walk(rootDir);
  return Array.from(keys);
}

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
  "nav_menu_aria",
  "mob_nav_aria",
  "dashboard_title",
  "students_title",
  "finance_title",
  "schedule_title",
  "calendar_title",
  "profile_title",
  "settings_title",
  "settings_signout",
  "settings_currency_hint",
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
  "hw_submitted",
  "auth_saved_accounts",
  "auth_remove_saved",
  "p_phone_hint",
  "pub_meta_desc",
  "not_found_title",
  "not_found_sub",
  "not_found_home",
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
  test("every key in allLangStrings.ru, CORE_UI_KEYS, and static src t() calls resolves to non-empty translated text in all 7 languages", () => {
    const srcRoot = path.resolve(import.meta.dirname ?? ".", "..");
    const staticKeys = collectStaticTranslationKeys(srcRoot);
    const allKeys = Array.from(
      new Set([...Object.keys(allLangStrings.ru), ...CORE_UI_KEYS, ...staticKeys]),
    );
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
      "hw_submitted",
      "settings_currency_hint",
      "not_found_title",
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

  test("copy modules (financeCopy, appSyncCopy, resetAccountCopy, SEO) cover all 7 languages", () => {
    for (const lang of ALL_LANGS) {
      const fin = financeCopy(lang);
      for (const [k, v] of Object.entries(fin)) {
        assert.ok(v.trim().length > 0, `Empty financeCopy.${lang}.${k}`);
      }
      const sync = appSyncCopy(lang);
      for (const [k, v] of Object.entries(sync)) {
        assert.ok(v.trim().length > 0, `Empty appSyncCopy.${lang}.${k}`);
      }
      const resetAcc = resetAccountCopy(lang);
      for (const [k, v] of Object.entries(resetAcc)) {
        assert.ok(v.trim().length > 0, `Empty resetAccountCopy.${lang}.${k}`);
      }
      assert.ok(LANDING_SEO[lang].title.length > 0);
      assert.ok(PREMIUM_SEO[lang].title.length > 0);
      assert.ok(LANDING_FAQ_COPY[lang].title.length > 0);
    }
  });

  test("formatGrantedDurationLabel, formatGrantedPeriodRange, and formatAdminAuditDetail translate into all 7 languages", () => {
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

      const auditDays = formatAdminAuditDetail(
        { action: "grant_plan", detail: "Выдан Premium Pro на 30 дн." },
        t,
      );
      assert.ok(auditDays.includes("Premium Pro"));
      assert.ok(auditDays.includes("30"));

      const auditBanned = formatAdminAuditDetail(
        { action: "ban", detail: "Заблокирован (Spam)" },
        t,
      );
      assert.ok(auditBanned.includes("Spam"));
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

  test("Free, Premium, and Premium Pro comparison table and perks scale progressively across all 7 languages", () => {
    for (const lang of ALL_LANGS) {
      const { plans, comparison } = planContent(lang);
      const freePlan = plans.find((p) => p.id === "free");
      const premiumPlan = plans.find((p) => p.id === "premium");
      const proPlan = plans.find((p) => p.id === "pro");
      assert.ok(freePlan);
      assert.ok(premiumPlan);
      assert.ok(proPlan);
      assert.ok(
        freePlan.perks.length >= 7,
        `${lang} Free perks should include core + uploads + dayTimes + partial payments`,
      );
      assert.ok(premiumPlan.perks.length >= 7, `${lang} Premium perks should expand on Free`);
      assert.ok(
        premiumPlan.perks.some((p) => p.includes("/s")),
        `${lang} Premium perks should include /s portal`,
      );
      assert.ok(proPlan.perks.length >= 10, `${lang} Pro perks should include report & workload`);
      const premiumStepUpRows = comparison.features.filter(
        (f) => f.free === false && f.premium === true && f.pro === true,
      );
      assert.ok(
        premiumStepUpRows.length >= 5,
        `${lang} comparison should list at least 5 Premium-unlocked features over Free`,
      );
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
