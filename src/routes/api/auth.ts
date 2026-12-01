import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export const Route = createFileRoute("/api/auth")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: Record<string, unknown>;
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return json({ ok: false, code: "validation_failed", error: "Invalid JSON body" }, 400);
        }

        const action = typeof body.action === "string" ? body.action : "";
        const { confirmUnconfirmedWithPassword, registerConfirmedUser } =
          await import("@/lib/auth-confirm.server");

        if (action === "register") {
          const res = await registerConfirmedUser(body.email, body.password);
          return json(res.body, res.status);
        }

        if (action === "confirm-unconfirmed") {
          const res = await confirmUnconfirmedWithPassword(body.email, body.password);
          return json(res.body, res.status);
        }

        return json({ ok: false, code: "validation_failed", error: "Unknown action" }, 400);
      },
    },
  },
});
