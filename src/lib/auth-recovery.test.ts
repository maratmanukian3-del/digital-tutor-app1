import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { buildResetNavigationOptions, parseRecoveryParams } from "./auth-recovery";

describe("auth recovery link parsing", () => {
  test("parses implicit hash recovery tokens on root or reset route", () => {
    const parsed = parseRecoveryParams(
      "",
      "#access_token=tok123&refresh_token=ref456&type=recovery",
      "/",
    );
    assert.equal(parsed.hasRecoverySignal, true);
    assert.equal(parsed.type, "recovery");
    assert.equal(parsed.accessToken, "tok123");
    assert.equal(parsed.refreshToken, "ref456");
    assert.equal(parsed.hasError, false);
  });

  test("parses token_hash query recovery parameters", () => {
    const parsed = parseRecoveryParams("?token_hash=abc123&type=recovery", "", "/");
    assert.equal(parsed.hasRecoverySignal, true);
    assert.equal(parsed.tokenHash, "abc123");
    assert.equal(parsed.type, "recovery");
  });

  test("parses PKCE code parameter on /reset-password", () => {
    const parsed = parseRecoveryParams("?code=pkce-xyz", "", "/reset-password");
    assert.equal(parsed.hasRecoverySignal, true);
    assert.equal(parsed.code, "pkce-xyz");

    const onRoot = parseRecoveryParams("?code=pkce-xyz", "", "/");
    assert.equal(onRoot.hasRecoverySignal, false);
  });

  test("detects expired/error parameters in search or hash", () => {
    const fromHash = parseRecoveryParams(
      "",
      "#error=access_denied&error_code=otp_expired&error_description=Link+expired",
      "/reset-password",
    );
    assert.equal(fromHash.hasError, true);
    assert.equal(fromHash.errorCode, "otp_expired");
  });

  test("buildResetNavigationOptions preserves query and hash parameters when redirecting", () => {
    const opts = buildResetNavigationOptions(
      "?token_hash=th1&type=recovery",
      "#access_token=a1&type=recovery",
    );
    assert.equal(opts.to, "/reset-password");
    assert.equal(opts.replace, true);
    assert.deepEqual(opts.search, { token_hash: "th1", type: "recovery" });
    assert.equal(opts.hash, "access_token=a1&type=recovery");
  });
});
