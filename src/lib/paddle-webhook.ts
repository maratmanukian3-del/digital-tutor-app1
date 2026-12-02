import crypto from "node:crypto";
import type { Period, PlanId, SubscriptionInfo } from "./admin-logic";

export type PaddlePriceEntry = {
  plan: PlanId;
  period: Period;
};

export type PaddleSignatureVerifyResult =
  | { ok: true; timestamp: number }
  | {
      ok: false;
      reason:
        "missing_secret" | "missing_header" | "invalid_header" | "expired" | "invalid_signature";
    };

export type PaddleWebhookOutcome =
  | {
      handled: true;
      eventId: string;
      eventType: string;
      userId: string;
      email: string;
      subscription: SubscriptionInfo;
    }
  | {
      handled: false;
      reason: string;
      eventId?: string;
      eventType?: string;
    };

export function parsePaddleSignatureHeader(
  header: string | null | undefined,
): { ts: number; h1: string[] } | null {
  if (!header || typeof header !== "string") return null;
  let ts: number | null = null;
  const h1: string[] = [];

  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!val) continue;
    if (key === "ts") {
      const parsed = Number(val);
      if (Number.isInteger(parsed) && parsed > 0) ts = parsed;
    } else if (key === "h1") {
      h1.push(val.toLowerCase());
    }
  }

  if (ts === null || h1.length === 0) return null;
  return { ts, h1 };
}

export function verifyPaddleWebhookSignature(params: {
  rawBody: string;
  signatureHeader: string | null | undefined;
  secret: string | null | undefined;
  nowSeconds?: number;
  toleranceSeconds?: number;
}): PaddleSignatureVerifyResult {
  const secret = (params.secret ?? "").trim();
  if (!secret) {
    return { ok: false, reason: "missing_secret" };
  }
  if (!params.signatureHeader) {
    return { ok: false, reason: "missing_header" };
  }
  const parsed = parsePaddleSignatureHeader(params.signatureHeader);
  if (!parsed) {
    return { ok: false, reason: "invalid_header" };
  }

  const tolerance = params.toleranceSeconds ?? 300;
  const nowSec = params.nowSeconds ?? Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - parsed.ts) > tolerance) {
    return { ok: false, reason: "expired" };
  }

  const expectedHex = crypto
    .createHmac("sha256", secret)
    .update(`${parsed.ts}:${params.rawBody}`, "utf8")
    .digest("hex")
    .toLowerCase();

  const expectedBuf = Buffer.from(expectedHex, "utf8");
  for (const sig of parsed.h1) {
    if (sig.length !== expectedHex.length) continue;
    const candidateBuf = Buffer.from(sig, "utf8");
    if (crypto.timingSafeEqual(expectedBuf, candidateBuf)) {
      return { ok: true, timestamp: parsed.ts };
    }
  }

  return { ok: false, reason: "invalid_signature" };
}

export function resolvePaddlePriceMap(
  env: Record<string, string | undefined>,
): Record<string, PaddlePriceEntry> {
  const map: Record<string, PaddlePriceEntry> = {};
  const entries: [string | undefined, PaddlePriceEntry][] = [
    [env["PADDLE_PRICE_ID_PREMIUM_MONTH"], { plan: "premium", period: "month" }],
    [env["PADDLE_PRICE_ID_PREMIUM_YEAR"], { plan: "premium", period: "year" }],
    [env["PADDLE_PRICE_ID_PRO_MONTH"], { plan: "pro", period: "month" }],
    [env["PADDLE_PRICE_ID_PRO_YEAR"], { plan: "pro", period: "year" }],
  ];
  for (const [id, entry] of entries) {
    const trimmed = id?.trim();
    if (trimmed) map[trimmed] = entry;
  }
  return map;
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === "object" && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function extractPriceIds(data: Record<string, unknown>): string[] {
  const ids: string[] = [];
  const items = Array.isArray(data.items) ? data.items : [];
  for (const item of items) {
    const rec = asRecord(item);
    if (!rec) continue;
    const price = asRecord(rec.price);
    if (price && typeof price.id === "string" && price.id.trim()) {
      ids.push(price.id.trim());
    } else if (typeof rec.price_id === "string" && rec.price_id.trim()) {
      ids.push(rec.price_id.trim());
    }
  }
  return ids;
}

function extractBillingPeriod(data: Record<string, unknown>): {
  startedAt: string;
  expiresAt: string | null;
} {
  const billingPeriod = asRecord(data.current_billing_period);
  const startedAt =
    (billingPeriod && typeof billingPeriod.starts_at === "string" && billingPeriod.starts_at) ||
    (typeof data.started_at === "string" && data.started_at) ||
    (typeof data.created_at === "string" && data.created_at) ||
    new Date().toISOString();

  const expiresAt =
    (billingPeriod && typeof billingPeriod.ends_at === "string" && billingPeriod.ends_at) ||
    (typeof data.next_billed_at === "string" && data.next_billed_at) ||
    null;

  return { startedAt, expiresAt };
}

function extractPeriodInterval(data: Record<string, unknown>): Period {
  const cycle = asRecord(data.billing_cycle);
  if (cycle && cycle.interval === "year") return "year";
  const items = Array.isArray(data.items) ? data.items : [];
  for (const item of items) {
    const price = asRecord(asRecord(item)?.price);
    const priceCycle = asRecord(price?.billing_cycle);
    if (priceCycle && priceCycle.interval === "year") return "year";
  }
  return "month";
}

function defaultExpiryFrom(startedAtIso: string, period: Period): string {
  const base = new Date(startedAtIso);
  const start = Number.isNaN(base.getTime()) ? new Date() : base;
  const end = new Date(start);
  if (period === "year") end.setFullYear(end.getFullYear() + 1);
  else end.setMonth(end.getMonth() + 1);
  return end.toISOString();
}

export function mapPaddleWebhookEvent(
  payload: unknown,
  priceMap: Record<string, PaddlePriceEntry>,
): PaddleWebhookOutcome {
  const root = asRecord(payload);
  if (!root) return { handled: false, reason: "Invalid webhook payload" };

  const eventId = typeof root.event_id === "string" ? root.event_id : "";
  const eventType = typeof root.event_type === "string" ? root.event_type : "";
  const data = asRecord(root.data);
  if (!eventType || !data) {
    return { handled: false, reason: "Missing event_type or data", eventId, eventType };
  }

  const customData = asRecord(data.custom_data);
  const customer = asRecord(data.customer);
  const userId =
    (customData && typeof customData.user_id === "string" && customData.user_id.trim()) ||
    (customData && typeof customData.userId === "string" && customData.userId.trim()) ||
    "";
  const email =
    (customData && typeof customData.email === "string" && customData.email.trim().toLowerCase()) ||
    (customer && typeof customer.email === "string" && customer.email.trim().toLowerCase()) ||
    (typeof data.customer_email === "string" && data.customer_email.trim().toLowerCase()) ||
    "";

  if (!userId && !email) {
    return {
      handled: false,
      reason: "Missing user identifier in custom_data or customer",
      eventId,
      eventType,
    };
  }

  const activeEvents = new Set([
    "subscription.activated",
    "subscription.resumed",
    "subscription.updated",
    "transaction.completed",
  ]);
  const downgradeEvents = new Set([
    "subscription.canceled",
    "subscription.paused",
    "subscription.past_due",
  ]);

  if (downgradeEvents.has(eventType)) {
    return {
      handled: true,
      eventId,
      eventType,
      userId,
      email,
      subscription: {
        plan: "free",
        period: "month",
        startedAt: null,
        expiresAt: null,
        demo: false,
        grantedByAdmin: false,
        lifetime: false,
      },
    };
  }

  if (!activeEvents.has(eventType)) {
    return {
      handled: false,
      reason: `Ignored event_type: ${eventType}`,
      eventId,
      eventType,
    };
  }

  const status = typeof data.status === "string" ? data.status.toLowerCase() : "";
  if (
    eventType.startsWith("subscription.") &&
    (status === "canceled" || status === "paused" || status === "past_due")
  ) {
    return {
      handled: true,
      eventId,
      eventType,
      userId,
      email,
      subscription: {
        plan: "free",
        period: "month",
        startedAt: null,
        expiresAt: null,
        demo: false,
        grantedByAdmin: false,
        lifetime: false,
      },
    };
  }

  if (
    eventType === "transaction.completed" &&
    status &&
    status !== "completed" &&
    status !== "paid"
  ) {
    return {
      handled: false,
      reason: `Transaction status ${status} not settled`,
      eventId,
      eventType,
    };
  }

  const priceIds = extractPriceIds(data);
  let resolvedPlan: PlanId | null = null;
  let resolvedPeriod: Period = extractPeriodInterval(data);

  for (const pid of priceIds) {
    const match = priceMap[pid];
    if (match) {
      resolvedPlan = match.plan;
      resolvedPeriod = match.period;
      break;
    }
  }

  if (!resolvedPlan) {
    if (Object.keys(priceMap).length > 0) {
      return {
        handled: false,
        reason: "Unrecognized Paddle price ID",
        eventId,
        eventType,
      };
    }
    const rawPlan = customData && typeof customData.plan === "string" ? customData.plan : "";
    if (rawPlan === "premium" || rawPlan === "pro") {
      resolvedPlan = rawPlan;
    } else {
      return {
        handled: false,
        reason: "No matching Paddle price ID configured",
        eventId,
        eventType,
      };
    }
  }

  const { startedAt, expiresAt } = extractBillingPeriod(data);
  return {
    handled: true,
    eventId,
    eventType,
    userId,
    email,
    subscription: {
      plan: resolvedPlan,
      period: resolvedPeriod,
      startedAt,
      expiresAt: expiresAt ?? defaultExpiryFrom(startedAt, resolvedPeriod),
      demo: false,
      grantedByAdmin: false,
      lifetime: false,
    },
  };
}
