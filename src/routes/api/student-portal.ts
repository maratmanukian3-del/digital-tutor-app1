import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import type { StudentPortalSnapshot } from "@/lib/student-portal";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

export const Route = createFileRoute("/api/student-portal")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { fetchLiveStudentPortalSnapshot } = await import("@/lib/student-portal.server");
        const url = new URL(request.url);
        const uid = url.searchParams.get("u") ?? "";
        const sid = url.searchParams.get("s") ?? "";
        const token = url.searchParams.get("k") ?? "";

        const res = await fetchLiveStudentPortalSnapshot({ uid, sid, token });
        if (!res.ok) {
          return json({ ok: false, reason: res.reason }, res.status);
        }
        return json({ ok: true, snapshot: res.snapshot });
      },
      POST: async ({ request }) => {
        const { verifyDirectoryActor } = await import("@/lib/directory.server");
        const { saveLocalStudentPortalRecord } = await import("@/lib/student-portal.server");

        const actor = await verifyDirectoryActor(request);
        if (!actor.authenticated) {
          return json({ error: actor.error }, actor.status);
        }

        let body: Record<string, unknown>;
        try {
          body = (await request.json()) as Record<string, unknown>;
        } catch {
          return json({ error: "Invalid JSON body" }, 400);
        }

        const uid = String(body.uid ?? "").trim();
        const sid = String(body.sid ?? "").trim();
        const token = String(body.token ?? "").trim();
        const enabled = body.enabled !== false;
        const snapshot = body.snapshot as StudentPortalSnapshot | undefined;

        if (!uid || !sid || !token || !snapshot || snapshot.sid !== sid) {
          return json({ error: "Invalid portal payload" }, 400);
        }

        if (actor.userId && uid !== actor.userId) {
          return json({ error: "Forbidden" }, 403);
        }

        saveLocalStudentPortalRecord({ uid, sid, token, enabled, snapshot });
        return json({ ok: true });
      },
    },
  },
});
