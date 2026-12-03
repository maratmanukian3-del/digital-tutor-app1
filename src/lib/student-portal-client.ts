import { supabase } from "@/integrations/supabase/client";
import type { StudentPortalSnapshot } from "./student-portal";

export async function publishStudentPortalSnapshot(params: {
  uid: string;
  sid: string;
  token: string;
  enabled: boolean;
  snapshot: StudentPortalSnapshot;
}): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const headers: Record<string, string> = {
      "content-type": "application/json",
    };
    const { data } = await supabase.auth.getSession();
    const accessToken = data?.session?.access_token;
    if (accessToken) {
      headers["authorization"] = `Bearer ${accessToken}`;
    }
    const email = data?.session?.user?.email;
    if (email) {
      headers["x-actor-email"] = email;
    }
    await fetch("/api/student-portal", {
      method: "POST",
      headers,
      body: JSON.stringify(params),
      keepalive: true,
    });
  } catch {
    /* ignore background live-cache publish error */
  }
}
