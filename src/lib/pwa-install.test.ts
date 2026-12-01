import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { evaluateStandaloneDisplayMode } from "./pwa-install";

describe("PWA standalone install detection", () => {
  test("never reports installed when running inside an iframe", () => {
    assert.equal(
      evaluateStandaloneDisplayMode({
        inFrame: true,
        mediaStandalone: true,
        navigatorStandalone: true,
      }),
      false,
    );
  });

  test("reports false in a normal browser tab", () => {
    assert.equal(
      evaluateStandaloneDisplayMode({
        inFrame: false,
        mediaStandalone: false,
        navigatorStandalone: false,
      }),
      false,
    );
  });

  test("reports true only for top-level standalone display mode", () => {
    assert.equal(
      evaluateStandaloneDisplayMode({
        inFrame: false,
        mediaStandalone: true,
        navigatorStandalone: false,
      }),
      true,
    );
    assert.equal(
      evaluateStandaloneDisplayMode({
        inFrame: false,
        mediaStandalone: false,
        navigatorStandalone: true,
      }),
      true,
    );
  });
});
