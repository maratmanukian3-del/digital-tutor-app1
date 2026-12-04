import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  applyBanState,
  applyPlanGrant,
  computeSubscriptionExpiry,
  daysUntilExpiry,
  effectiveSubscription,
  ensureUniqueProfileId,
  formatGrantedDurationLabel,
  formatGrantedPeriodRange,
  FREE_SUBSCRIPTION,
  generateProfileId,
  getPlanCapabilities,
  isAdminEmail,
  isExpiringSoon,
  isPlanLockedByAdmin,
  isSubscriptionExpired,
  matchesUserQuery,
  normalizeProfileId,
  subscriptionAdminGrantSignature,
  type DirectoryUser,
} from "./admin-logic";
import { buildCsvContent, csvEscapeCell } from "./csv-export";

const makeUser = (patch: Partial<DirectoryUser> = {}): DirectoryUser => ({
  userId: "u-1",
  profileId: generateProfileId("u-1"),
  email: "tutor@example.com",
  fullName: "Анна Коваленко",
  subject: "Математика",
  city: "Киев",
  isAdmin: false,
  banned: false,
  banReason: "",
  bannedAt: null,
  subscription: { ...FREE_SUBSCRIPTION },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...patch,
});

describe("Profile ID & Admin Logic", () => {
  test("generateProfileId produces deterministic 6-digit numeric IDs", () => {
    const id1 = generateProfileId("local-user-123");
    const id2 = generateProfileId("local-user-123");
    const id3 = generateProfileId("local-user-456");

    assert.match(id1, /^\d{6}$/);
    assert.match(id3, /^\d{6}$/);
    assert.equal(id1, id2);
    assert.notEqual(id1, id3);
  });

  test("ensureUniqueProfileId avoids collisions with existing 6-digit IDs", () => {
    const base = generateProfileId("collision-seed");
    const resolved = ensureUniqueProfileId("collision-seed", [base]);
    assert.match(resolved, /^\d{6}$/);
    assert.notEqual(resolved, base);

    const resolvedAgain = ensureUniqueProfileId("collision-seed", [base, resolved]);
    assert.match(resolvedAgain, /^\d{6}$/);
    assert.notEqual(resolvedAgain, base);
    assert.notEqual(resolvedAgain, resolved);
  });

  test("normalizeProfileId handles whitespace and hyphenated 6-digit input", () => {
    assert.equal(normalizeProfileId("482913"), "482913");
    assert.equal(normalizeProfileId("  482 913  "), "482913");
    assert.equal(normalizeProfileId("482-913"), "482913");
    assert.equal(normalizeProfileId("user2@example.com"), "user2@example.com");
  });

  test("isAdminEmail recognizes owner email case-insensitively", () => {
    assert.equal(isAdminEmail("maratmanukian3@gmail.com"), true);
    assert.equal(isAdminEmail("  MARATMANUKIAN3@GMAIL.COM "), true);
    assert.equal(isAdminEmail("tutor@example.com"), false);
    assert.equal(isAdminEmail(null), false);
  });

  test("matchesUserQuery finds users by 6-digit profileId, partial digits, email, or name", () => {
    const user = makeUser({ profileId: "482917", email: "ivan@test.com", fullName: "Иван Петров" });
    assert.equal(matchesUserQuery(user, "482917"), true);
    assert.equal(matchesUserQuery(user, "482 917"), true);
    assert.equal(matchesUserQuery(user, "4829"), true);
    assert.equal(matchesUserQuery(user, "ivan@test"), true);
    assert.equal(matchesUserQuery(user, "иван"), true);
    assert.equal(matchesUserQuery(user, "999999"), false);
  });

  test("applyPlanGrant sets timed and lifetime subscriptions and creates audit entry", () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const user = makeUser();

    const timed = applyPlanGrant(user, {
      plan: "premium",
      durationDays: 30,
      actorEmail: "maratmanukian3@gmail.com",
      now,
    });
    assert.equal(timed.user.subscription.plan, "premium");
    assert.equal(timed.user.subscription.grantedByAdmin, true);
    assert.equal(timed.user.subscription.lifetime, false);
    assert.equal(timed.user.subscription.expiresAt, "2026-07-01T12:00:00.000Z");
    assert.equal(timed.audit.action, "grant_plan");
    assert.equal(isPlanLockedByAdmin(timed.user.subscription, now), true);
    assert.ok(subscriptionAdminGrantSignature(timed.user.subscription));

    const lifetime = applyPlanGrant(user, {
      plan: "pro",
      durationDays: null,
      actorEmail: "maratmanukian3@gmail.com",
      now,
    });
    assert.equal(lifetime.user.subscription.plan, "pro");
    assert.equal(lifetime.user.subscription.lifetime, true);
    assert.equal(lifetime.user.subscription.expiresAt, null);
    assert.equal(
      isSubscriptionExpired(lifetime.user.subscription, new Date("2030-01-01T00:00:00Z")),
      false,
    );
    assert.equal(isExpiringSoon(lifetime.user.subscription, now), false);

    const revoked = applyPlanGrant(lifetime.user, {
      plan: "free",
      durationDays: null,
      actorEmail: "maratmanukian3@gmail.com",
      now,
    });
    assert.equal(revoked.user.subscription.plan, "free");
    assert.equal(revoked.audit.action, "revoke_plan");
    assert.equal(isPlanLockedByAdmin(revoked.user.subscription, now), false);
    assert.equal(subscriptionAdminGrantSignature(revoked.user.subscription), null);
  });

  test("daysUntilExpiry and isExpiringSoon detect subscriptions expiring within 3 days", () => {
    const start = new Date("2026-06-01T00:00:00.000Z");
    const expiresAt = computeSubscriptionExpiry(7, start);
    const sub = {
      plan: "pro" as const,
      period: "month" as const,
      startedAt: start.toISOString(),
      expiresAt,
      demo: false,
      grantedByAdmin: true,
      lifetime: false,
    };

    assert.equal(daysUntilExpiry(sub, new Date("2026-06-02T00:00:00.000Z")), 6);
    assert.equal(isExpiringSoon(sub, new Date("2026-06-02T00:00:00.000Z")), false);

    assert.equal(daysUntilExpiry(sub, new Date("2026-06-06T12:00:00.000Z")), 2);
    assert.equal(isExpiringSoon(sub, new Date("2026-06-06T12:00:00.000Z")), true);

    assert.equal(effectiveSubscription(sub, new Date("2026-06-07T23:59:59.000Z")).plan, "pro");
    assert.equal(effectiveSubscription(sub, new Date("2026-06-08T00:00:00.000Z")).plan, "free");
  });

  test("applyBanState requires a non-empty reason, toggles ban, and prevents banning admins", () => {
    const user = makeUser();
    assert.throws(() =>
      applyBanState(user, {
        banned: true,
        reason: "",
        actorEmail: "maratmanukian3@gmail.com",
      }),
    );
    assert.throws(() =>
      applyBanState(user, {
        banned: true,
        reason: "   ",
        actorEmail: "maratmanukian3@gmail.com",
      }),
    );

    const banned = applyBanState(user, {
      banned: true,
      reason: "  Нарушение правил  ",
      actorEmail: "maratmanukian3@gmail.com",
    });
    assert.equal(banned.user.banned, true);
    assert.equal(banned.user.banReason, "Нарушение правил");
    assert.equal(banned.audit.action, "ban");

    const unbanned = applyBanState(banned.user, {
      banned: false,
      actorEmail: "maratmanukian3@gmail.com",
    });
    assert.equal(unbanned.user.banned, false);
    assert.equal(unbanned.user.banReason, "");
    assert.equal(unbanned.audit.action, "unban");

    const adminUser = makeUser({ isAdmin: true, email: "maratmanukian3@gmail.com" });
    assert.throws(() =>
      applyBanState(adminUser, {
        banned: true,
        reason: "Нарушение правил",
        actorEmail: "maratmanukian3@gmail.com",
      }),
    );
  });

  test("CSV export escapes quotes and neutralizes formula injection", () => {
    assert.equal(csvEscapeCell("=SUM(A1:A2)"), "'=SUM(A1:A2)");
    assert.equal(csvEscapeCell("+cmd|calc"), "'+cmd|calc");
    assert.equal(csvEscapeCell(-250), "-250");
    assert.equal(csvEscapeCell('Иван "Петров"'), '"Иван ""Петров"""');

    const csv = buildCsvContent(["Имя", "Сумма"], [["Анна", 400]]);
    assert.ok(csv.startsWith("\uFEFF"));
    assert.ok(csv.includes("Имя,Сумма\r\nАнна,400"));
  });

  test("formatGrantedDurationLabel and formatGrantedPeriodRange format human duration and date span", () => {
    const startYear = new Date(2026, 0, 15, 12, 0, 0);
    const endYear = new Date(2027, 0, 15, 12, 0, 0);
    const yearlySub = {
      startedAt: startYear.toISOString(),
      expiresAt: endYear.toISOString(),
      lifetime: false,
    };
    assert.equal(formatGrantedDurationLabel(yearlySub), "на 1 год");
    assert.equal(formatGrantedPeriodRange(yearlySub), "15.01.2026 — 15.01.2027");

    const startMonth = new Date(2026, 4, 1, 12, 0, 0);
    const endMonth = new Date(2026, 4, 31, 12, 0, 0);
    assert.equal(
      formatGrantedDurationLabel({
        startedAt: startMonth.toISOString(),
        expiresAt: endMonth.toISOString(),
        lifetime: false,
      }),
      "на 1 месяц",
    );

    const endTwoDays = new Date(2026, 4, 3, 12, 0, 0);
    assert.equal(
      formatGrantedDurationLabel({
        startedAt: startMonth.toISOString(),
        expiresAt: endTwoDays.toISOString(),
        lifetime: false,
      }),
      "на 2 дня",
    );

    const lifetimeSub = {
      startedAt: startYear.toISOString(),
      expiresAt: null,
      lifetime: true,
    };
    assert.equal(formatGrantedDurationLabel(lifetimeSub), "бессрочно");
    assert.equal(formatGrantedPeriodRange(lifetimeSub), "Бессрочно (с 15.01.2026)");
  });

  test("expired admin-granted subscription unlocks self-purchase cleanly", () => {
    const start = new Date("2026-06-01T00:00:00.000Z");
    const target = makeUser();
    const { user } = applyPlanGrant(target, {
      plan: "pro",
      durationDays: 7,
      actorEmail: "maratmanukian3@gmail.com",
      now: start,
    });

    assert.equal(
      isPlanLockedByAdmin(user.subscription, new Date("2026-06-07T12:00:00.000Z")),
      true,
    );

    const afterExpiry = new Date("2026-06-09T00:00:00.000Z");
    assert.equal(isPlanLockedByAdmin(user.subscription, afterExpiry), false);
    const effective = effectiveSubscription(user.subscription, afterExpiry);
    assert.equal(effective.plan, "free");
    assert.equal(effective.grantedByAdmin, false);
  });

  test("getPlanCapabilities scales progressively across Free, Premium, and Premium Pro", () => {
    const free = getPlanCapabilities("free");
    const premium = getPlanCapabilities("premium");
    const pro = getPlanCapabilities("pro");

    assert.deepEqual(free, {
      studentPortal: false,
      flexibleSchedule: true,
      conflictDetection: false,
      fileUploads: true,
      autoCompleteLessons: false,
      fullFinances: false,
      calendarExport: false,
      incomeAnalytics: false,
      hourlyWorkload: false,
      paymentHistory: false,
      financialReport: false,
      tutorReminders: false,
    });

    assert.deepEqual(premium, {
      studentPortal: true,
      flexibleSchedule: true,
      conflictDetection: true,
      fileUploads: true,
      autoCompleteLessons: true,
      fullFinances: true,
      calendarExport: true,
      incomeAnalytics: false,
      hourlyWorkload: false,
      paymentHistory: false,
      financialReport: false,
      tutorReminders: false,
    });

    assert.deepEqual(pro, {
      studentPortal: true,
      flexibleSchedule: true,
      conflictDetection: true,
      fileUploads: true,
      autoCompleteLessons: true,
      fullFinances: true,
      calendarExport: true,
      incomeAnalytics: true,
      hourlyWorkload: true,
      paymentHistory: true,
      financialReport: true,
      tutorReminders: true,
    });

    for (const key of Object.keys(pro) as Array<keyof typeof pro>) {
      if (free[key]) assert.equal(premium[key], true);
      if (premium[key]) assert.equal(pro[key], true);
    }
  });
});
