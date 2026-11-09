import "./dev-refresh.js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type Ctx = { user: User | null; loading: boolean; recovery: boolean; finishRecovery: () => void };
const AuthContext = createContext<Ctx | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    let active = true;
    const validate = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (!active) return;
      const next = error ? null : data.user;
      setUser(next);
      setRecovery(Boolean(next && sessionStorage.getItem("digital-tutor.recovery") === next.id));
      setLoading(false);
    };
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session) {
        sessionStorage.setItem("digital-tutor.recovery", session.user.id);
        setRecovery(true);
      }
      if (event === "SIGNED_OUT") {
        sessionStorage.removeItem("digital-tutor.recovery");
        setUser(null); setRecovery(false); setLoading(false);
      } else if (event !== "TOKEN_REFRESHED") {
        // Run outside the auth callback lock.
        setTimeout(() => { void validate(); }, 0);
      }
    });
    void validate();
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  const value = useMemo(() => ({ user, loading, recovery, finishRecovery: () => {
    sessionStorage.removeItem("digital-tutor.recovery"); setRecovery(false);
  } }), [user, loading, recovery]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
