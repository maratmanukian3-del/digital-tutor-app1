import { test } from "node:test";
import assert from "node:assert/strict";
import { accountError } from "./account-errors";
import { resetCopy } from "./reset-copy";

test("an unconfirmed email must request confirmation rather than report a wrong password", () => {
  assert.equal(accountError({ code: "email_not_confirmed" }, "ru"), resetCopy("ru").verify);
  assert.notEqual(accountError({ code: "email_not_confirmed" }, "ru"), accountError({ code: "invalid_credentials" }, "ru"));
});
test("breached-password rejection is distinct from invalid credentials", () => {
  assert.notEqual(accountError({ code: "weak_password" }, "ru"), accountError({ code: "invalid_credentials" }, "ru"));
});