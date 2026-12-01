import { describe, test } from "node:test";
import assert from "node:assert/strict";
import {
  isEmailNotConfirmedError,
  isValidAuthEmail,
  normalizeAuthEmail,
  validateAuthCredentials,
} from "./auth-validation";

describe("auth credential validation", () => {
  test("normalizes email by trimming whitespace and lowercasing", () => {
    assert.equal(normalizeAuthEmail("  Teacher@Example.COM "), "teacher@example.com");
    assert.equal(normalizeAuthEmail(null), "");
  });

  test("validates email addresses cleanly", () => {
    assert.equal(isValidAuthEmail("tutor@school.org"), true);
    assert.equal(isValidAuthEmail("bad-email"), false);
    assert.equal(isValidAuthEmail("a@b"), false);
    assert.equal(isValidAuthEmail(""), false);
  });

  test("enforces minimum 6-char password on registration", () => {
    const shortRes = validateAuthCredentials("register", "User@Example.COM", "12345");
    assert.equal(shortRes.ok, false);
    if (!shortRes.ok) {
      assert.equal(shortRes.code, "short_password");
      assert.equal(shortRes.status, 400);
    }

    const okRes = validateAuthCredentials("register", " User@Example.COM ", "123456");
    assert.deepEqual(okRes, {
      ok: true,
      email: "user@example.com",
      password: "123456",
    });
  });

  test("allows non-empty password for confirm-unconfirmed while rejecting empty passwords", () => {
    const emptyRes = validateAuthCredentials("confirm-unconfirmed", "a@b.co", "");
    assert.equal(emptyRes.ok, false);

    const legacyShortRes = validateAuthCredentials("confirm-unconfirmed", "a@b.co", "1234");
    assert.deepEqual(legacyShortRes, {
      ok: true,
      email: "a@b.co",
      password: "1234",
    });
  });

  test("detects Supabase email_not_confirmed errors reliably", () => {
    assert.equal(isEmailNotConfirmedError({ code: "email_not_confirmed" }), true);
    assert.equal(isEmailNotConfirmedError({ message: "Email not confirmed" }), true);
    assert.equal(isEmailNotConfirmedError({ code: "invalid_credentials" }), false);
    assert.equal(isEmailNotConfirmedError(null), false);
  });
});
