import { test } from "node:test";
import assert from "node:assert/strict";
import { accountCacheKey, mergeCloudValue } from "./cloud-state-values";

test("separate cloud accounts never share their profile cache", () => {
  assert.equal(accountCacheKey("profile", "account-a"), "profile:account-a");
  assert.notEqual(accountCacheKey("profile", "account-a"), accountCacheKey("profile", "account-b"));
  assert.notEqual(accountCacheKey("profile", "account-a"), accountCacheKey("profile", null));
});
test("cloud profile restores saved values without losing new defaults", () => {
  assert.deepEqual(mergeCloudValue({ city: "", age: 0 }, { age: 25 }, { city: "stale", age: 1 }), {
    city: "",
    age: 25,
  });
});
test("invalid remote data does not erase the account's cached profile", () => {
  assert.deepEqual(mergeCloudValue({ age: 0 }, null, { age: 25 }), { age: 25 });
});
