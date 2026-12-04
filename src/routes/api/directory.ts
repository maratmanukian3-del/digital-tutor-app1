import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import type { PlanId, SubscriptionInfo } from "@/lib/admin-logic";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export const Route = createFileRoute("/api/directory")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { getUserDirectoryStatus, listDirectoryForAdmin, verifyDirectoryActor } =
          await import("@/lib/directory.server");

        const actor = await verifyDirectoryActor(request);
        if (!actor.authenticated) {
          return json({ error: actor.error }, actor.status);
        }

        const url = new URL(request.url);
        const mode = url.searchParams.get("mode");

        if (mode === "admin") {
          if (!actor.isAdmin) {
            return json({ error: "Forbidden" }, 403);
          }
          return json(await listDirectoryForAdmin());
        }

        const userId = url.searchParams.get("userId") ?? "";
        const email = url.searchParams.get("email") ?? "";
        if (!userId && !email) {
          return json({ error: "Missing userId or email" }, 400);
        }

        if (
          actor.mode === "supabase" &&
          !actor.isAdmin &&
          ((userId && userId !== actor.userId) || (email && email.toLowerCase() !== actor.email))
        ) {
          return json({ error: "Forbidden" }, 403);
        }

        const status = await getUserDirectoryStatus(userId, email);
        return json({ status });
      },
      POST: async ({ request }) => {
        const {
          adminGrantPlan,
          adminSetBan,
          deleteDirectoryUserAndData,
          getUserDirectoryStatus,
          syncDirectoryUser,
          verifyDirectoryActor,
        } = await import("@/lib/directory.server");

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

        const action = String(body.action ?? "");

        if (action === "sync") {
          const userId = String(body.userId ?? "").trim();
          const email = String(body.email ?? "").trim();
          if (!userId || !email) {
            return json({ error: "userId and email are required" }, 400);
          }
          if (actor.mode === "supabase" && !actor.isAdmin && userId !== actor.userId) {
            return json({ error: "Forbidden: cannot sync another user" }, 403);
          }
          const user = await syncDirectoryUser({
            userId,
            email: actor.mode === "supabase" && !actor.isAdmin ? actor.email : email,
            fullName: typeof body.fullName === "string" ? body.fullName : undefined,
            subject: typeof body.subject === "string" ? body.subject : undefined,
            city: typeof body.city === "string" ? body.city : undefined,
            subscription:
              body.subscription && typeof body.subscription === "object"
                ? (body.subscription as SubscriptionInfo)
                : undefined,
          });
          return json({ status: user });
        }

        if (!actor.isAdmin) {
          return json({ error: "Forbidden: admin access required" }, 403);
        }

        const targetIdentifier = String(body.targetIdentifier ?? "").trim();
        if (!targetIdentifier) {
          return json({ error: "targetIdentifier is required" }, 400);
        }

        try {
          if (action === "grant_plan") {
            const plan = String(body.plan ?? "") as PlanId;
            if (plan !== "free" && plan !== "premium" && plan !== "pro") {
              return json({ error: "Invalid plan" }, 400);
            }
            const rawDays = body.durationDays;
            const durationDays = rawDays === null || rawDays === undefined ? null : Number(rawDays);
            const result = await adminGrantPlan({
              actorEmail: actor.email,
              targetIdentifier,
              plan,
              durationDays,
            });
            return json(result);
          }

          if (action === "ban" || action === "unban") {
            const reason = typeof body.reason === "string" ? body.reason.trim() : "";
            if (action === "ban" && !reason) {
              return json({ error: "Ban reason is required" }, 400);
            }
            const result = await adminSetBan({
              actorEmail: actor.email,
              targetIdentifier,
              banned: action === "ban",
              reason,
            });
            return json(result);
          }

          if (action === "delete_user") {
            const targetEmail = typeof body.email === "string" ? body.email.trim() : "";
            const target = await getUserDirectoryStatus(targetIdentifier, targetEmail);
            if (!target) {
              return json({ error: "User not found" }, 404);
            }
            if (target.isAdmin || target.userId === actor.userId) {
              return json({ error: "Cannot delete administrator account" }, 403);
            }
            await deleteDirectoryUserAndData({
              userId: target.userId,
              email: target.email,
            });
            return json({ ok: true, userId: target.userId });
          }

          return json({ error: "Unknown action" }, 400);
        } catch (err) {
          const message = err instanceof Error ? err.message : "Action failed";
          return json({ error: message }, message.includes("not found") ? 404 : 400);
        }
      },
    },
  },
});
