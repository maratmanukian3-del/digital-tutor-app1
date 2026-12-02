import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import {
  mapPaddleWebhookEvent,
  parsePaddleSignatureHeader,
  resolvePaddlePriceMap,
  verifyPaddleWebhookSignature,
} from "./paddle-webhook";

function signPayload(secret: string, ts: number, rawBody: string): string {
  const h1 = crypto.createHmac("sha256", secret).update(`${ts}:${rawBody}`, "utf8").digest("hex");
  return `ts=${ts};h1=${h1}`;
}

test("parsePaddleSignatureHeader extracts timestamp and signatures", () => {
  assert.deepEqual(parsePaddleSignatureHeader("ts=1700000000;h1=abcdef;h1=123456"), {
    ts: 1700000000,
    h1: ["abcdef", "123456"],
  });
  assert.equal(parsePaddleSignatureHeader("invalid"), null);
  assert.equal(parsePaddleSignatureHeader(null), null);
});

test("verifyPaddleWebhookSignature accepts valid HMAC-SHA256 signature within tolerance", () => {
  const secret = "pdl_ntfset_test_secret_123";
  const body = JSON.stringify({ event_type: "subscription.activated" });
  const now = 1764650000;
  const header = signPayload(secret, now - 10, body);

  const res = verifyPaddleWebhookSignature({
    rawBody: body,
    signatureHeader: header,
    secret,
    nowSeconds: now,
  });
  assert.equal(res.ok, true);
});

test("verifyPaddleWebhookSignature fails closed on missing secret, tampered body, or replay", () => {
  const secret = "pdl_ntfset_test_secret_123";
  const body = JSON.stringify({ event_type: "subscription.activated" });
  const now = 1764650000;
  const header = signPayload(secret, now, body);

  assert.deepEqual(
    verifyPaddleWebhookSignature({
      rawBody: body,
      signatureHeader: header,
      secret: "",
      nowSeconds: now,
    }),
    { ok: false, reason: "missing_secret" },
  );

  assert.deepEqual(
    verifyPaddleWebhookSignature({
      rawBody: body + " ",
      signatureHeader: header,
      secret,
      nowSeconds: now,
    }),
    { ok: false, reason: "invalid_signature" },
  );

  const staleHeader = signPayload(secret, now - 600, body);
  assert.deepEqual(
    verifyPaddleWebhookSignature({
      rawBody: body,
      signatureHeader: staleHeader,
      secret,
      nowSeconds: now,
      toleranceSeconds: 300,
    }),
    { ok: false, reason: "expired" },
  );
});

test("mapPaddleWebhookEvent maps mapped price IDs to authoritative subscription state", () => {
  const priceMap = resolvePaddlePriceMap({
    PADDLE_PRICE_ID_PREMIUM_MONTH: "pri_prem_m",
    PADDLE_PRICE_ID_PRO_YEAR: "pri_pro_y",
  });

  const activated = mapPaddleWebhookEvent(
    {
      event_id: "evt_1",
      event_type: "subscription.activated",
      data: {
        status: "active",
        custom_data: { user_id: "u-123", email: "Tutor@Example.com" },
        current_billing_period: {
          starts_at: "2026-12-01T00:00:00Z",
          ends_at: "2027-12-01T00:00:00Z",
        },
        items: [{ price: { id: "pri_pro_y" } }],
      },
    },
    priceMap,
  );

  assert.equal(activated.handled, true);
  if (activated.handled) {
    assert.equal(activated.userId, "u-123");
    assert.equal(activated.email, "tutor@example.com");
    assert.equal(activated.subscription.plan, "pro");
    assert.equal(activated.subscription.period, "year");
    assert.equal(activated.subscription.demo, false);
    assert.equal(activated.subscription.grantedByAdmin, false);
    assert.equal(activated.subscription.expiresAt, "2027-12-01T00:00:00Z");
  }

  const spoofed = mapPaddleWebhookEvent(
    {
      event_id: "evt_2",
      event_type: "subscription.activated",
      data: {
        status: "active",
        custom_data: { user_id: "u-123", plan: "pro" },
        items: [{ price: { id: "pri_unknown" } }],
      },
    },
    priceMap,
  );
  assert.equal(spoofed.handled, false);

  const canceled = mapPaddleWebhookEvent(
    {
      event_id: "evt_3",
      event_type: "subscription.canceled",
      data: {
        status: "canceled",
        custom_data: { user_id: "u-123" },
      },
    },
    priceMap,
  );
  assert.equal(canceled.handled, true);
  if (canceled.handled) {
    assert.equal(canceled.subscription.plan, "free");
    assert.equal(canceled.subscription.demo, false);
  }
});
