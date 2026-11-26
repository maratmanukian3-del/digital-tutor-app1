import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { MOBILE_PRIMARY_ROUTES, partitionMobileNavItems } from "./nav-layout";

describe("partitionMobileNavItems", () => {
  test("puts the 4 core destinations into primary tabs and remaining items into overflow", () => {
    const items = [
      { to: "/dashboard", label: "Dashboard" },
      { to: "/students", label: "Students" },
      { to: "/finances", label: "Finances" },
      { to: "/schedule", label: "Schedule" },
      { to: "/calendar", label: "Calendar" },
      { to: "/premium", label: "Premium" },
      { to: "/settings", label: "Settings" },
    ];
    const { primary, overflow } = partitionMobileNavItems(items);
    assert.deepEqual(
      primary.map((i) => i.to),
      [...MOBILE_PRIMARY_ROUTES],
    );
    assert.deepEqual(
      overflow.map((i) => i.to),
      ["/calendar", "/premium", "/settings"],
    );
  });

  test("includes admin route in overflow when present", () => {
    const items = [
      { to: "/dashboard" },
      { to: "/students" },
      { to: "/finances" },
      { to: "/schedule" },
      { to: "/calendar" },
      { to: "/premium" },
      { to: "/settings" },
      { to: "/admin" },
    ];
    const { primary, overflow } = partitionMobileNavItems(items);
    assert.equal(primary.length, 4);
    assert.equal(overflow.at(-1)?.to, "/admin");
  });
});
