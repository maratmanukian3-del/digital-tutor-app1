import { test } from "node:test";
import assert from "node:assert/strict";
import { canRevealLandingOnEntry, entryState, shouldRenderLanding } from "./entry-state";

const initial = {
  ready: true,
  returning: false,
  signedIn: false,
  askPassword: false,
  unlocked: false,
};
test("first visit displays the landing page", () => assert.equal(entryState(initial), "landing"));
test("returning signed-out visitors see sign-in instead of the landing", () =>
  assert.equal(entryState({ ...initial, returning: true }), "signin"));
test("active sessions go straight to the dashboard", () =>
  assert.equal(entryState({ ...initial, signedIn: true }), "dashboard"));
test("password-on-entry requires unlocking the session", () => {
  assert.equal(entryState({ ...initial, signedIn: true, askPassword: true }), "signin");
  assert.equal(
    entryState({ ...initial, signedIn: true, askPassword: true, unlocked: true }),
    "dashboard",
  );
});
test("session loading never displays the landing", () =>
  assert.equal(entryState({ ...initial, ready: false }), "loading"));

test("returning signed-out visitors hide landing by default, but can dismiss sign-in to view it", () => {
  assert.equal(canRevealLandingOnEntry({ entry: "signin", signedIn: false }), true);
  assert.equal(
    shouldRenderLanding({ entry: "signin", signedIn: false, showLanding: false }),
    false,
  );
  assert.equal(shouldRenderLanding({ entry: "signin", signedIn: false, showLanding: true }), true);
});

test("password-locked sessions can never dismiss to the landing page", () => {
  assert.equal(canRevealLandingOnEntry({ entry: "signin", signedIn: true }), false);
  assert.equal(shouldRenderLanding({ entry: "signin", signedIn: true, showLanding: true }), false);
  assert.equal(
    shouldRenderLanding({ entry: "loading", signedIn: false, showLanding: true }),
    false,
  );
});
