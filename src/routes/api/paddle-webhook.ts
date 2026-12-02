import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export const Route = createFileRoute("/api/paddle-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { mapPaddleWebhookEvent, resolvePaddlePriceMap, verifyPaddleWebhookSignature } =
          await import("@/lib/paddle-webhook");
        const { applyBillingSubscriptionUpdate } = await import("@/lib/directory.server");

        const rawBody = await request.text();
        const sigResult = verifyPaddleWebhookSignature({
          rawBody,
          signatureHeader: request.headers.get("paddle-signature"),
          secret: process.env["PADDLE_WEBHOOK_SECRET"],
        });

        if (!sigResult.ok) {
          if (sigResult.reason === "missing_secret") {
            return json({ ok: false, error: "Paddle webhook secret not configured" }, 503);
          }
          return json({ ok: false, error: "Invalid Paddle signature" }, 401);
        }

        let payload: unknown;
        try {
          payload = JSON.parse(rawBody);
        } catch {
          return json({ ok: false, error: "Invalid JSON payload" }, 400);
        }

        const priceMap = resolvePaddlePriceMap(process.env);
        const outcome = mapPaddleWebhookEvent(payload, priceMap);

        if (!outcome.handled) {
          return json({
            ok: true,
            handled: false,
            reason: outcome.reason,
            eventId: outcome.eventId ?? null,
          });
        }

        const result = await applyBillingSubscriptionUpdate({
          userId: outcome.userId,
          email: outcome.email,
          subscription: outcome.subscription,
        });

        return json({
          ok: true,
          handled: true,
          updated: result.updated,
          eventId: outcome.eventId,
          eventType: outcome.eventType,
        });
      },
    },
  },
});
