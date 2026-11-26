import { test } from "node:test";
import assert from "node:assert/strict";
import { accountError } from "./account-errors";
import { resetCopy } from "./reset-copy";

test("an unconfirmed email must request confirmation rather than report a wrong password", () => {
  assert.equal(accountError({ code: "email_not_confirmed" }, "ru"), resetCopy("ru").verify);
  assert.notEqual(
    accountError({ code: "email_not_confirmed" }, "ru"),
    accountError({ code: "invalid_credentials" }, "ru"),
  );
});
test("breached-password rejection is distinct from invalid credentials", () => {
  assert.notEqual(
    accountError({ code: "weak_password" }, "ru"),
    accountError({ code: "invalid_credentials" }, "ru"),
  );
});
test("identifies already registered email by message as well as code", () => {
  assert.equal(accountError({ message: "User already registered" }, "ru"), resetCopy("ru").exists);
  assert.equal(accountError({ code: "user_already_exists" }, "ru"), resetCopy("ru").exists);
});
test("identifies invalid email format and short password", () => {
  assert.ok(
    accountError({ message: "Unable to validate email address: invalid format" }, "ru").includes(
      "email",
    ),
  );
  assert.ok(
    accountError({ message: "Password should be at least 6 characters" }, "ru").includes("6"),
  );
});
