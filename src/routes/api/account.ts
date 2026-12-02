import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export const Route = createFileRoute("/api/account")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { deleteDirectoryUserAndData, verifyDirectoryActor } =
          await import("@/lib/directory.server");

        const actor = await verifyDirectoryActor(request);
        if (!actor.authenticated) {
          return json({ ok: false, error: actor.error }, actor.status);
        }

        let body: Record<string, unknown>;
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return json({ ok: false, error: "Invalid JSON body" }, 400);
        }

        if (body.action !== "delete-account") {
          return json({ ok: false, error: "Unknown action" }, 400);
        }

        await deleteDirectoryUserAndData({
          userId: actor.userId,
          email: actor.email,
        });

        return json({ ok: true });
      },
    },
  },
});
