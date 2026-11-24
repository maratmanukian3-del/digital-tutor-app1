
import "./dev-refresh.js";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type Ctx = {
  user: User | null;
  loading: boolean;
  recovery: boolean;
  finishRecovery: () => void;
  setLocalUser: (user: User | null) => void;
};

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();

        if (!active) return;

        if (error) {
          console.error("[Auth] Failed to load user:", error.message);
          setUser(null);
          setRecovery(false);
        } else {
          setUser(data.user);
          if (data.user) {
            sessionStorage.setItem("tutorflow.unlocked", data.user.id);
            localStorage.setItem("digital-tutor.returning-account", "true");
          }
          setRecovery(
            Boolean(
              data.user &&
              sessionStorage.getItem("digital-tutor.recovery") === data.user.id
            )
          );
        }
      } catch (error) {
        console.error("[Auth] Unexpected error:", error);
        if (active) {
          setUser(null);
          setRecovery(false);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, session) => {
        if (!active) return;

        if (event === "PASSWORD_RECOVERY" && session) {
          sessionStorage.setItem(
            "digital-tutor.recovery",
            session.user.id
          );
          setRecovery(true);
        }

        if (event === "SIGNED_OUT") {
          sessionStorage.removeItem("digital-tutor.recovery");
          setUser(null);
          setRecovery(false);
          setLoading(false);
          return;
        }

        if (event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION" ||
            event === "SIGNED_IN" || event === "USER_UPDATED") {
          setUser(session?.user ?? null);
          setLoading(false);
          if (session?.user) {
            sessionStorage.setItem("tutorflow.unlocked", session.user.id);
            localStorage.setItem("digital-tutor.returning-account", "true");
          }
        }
      });

    void loadUser();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      recovery,
      finishRecovery: () => {
        sessionStorage.removeItem("digital-tutor.recovery");
        setRecovery(false);
      },
      setLocalUser: (u: User | null) => {
        setUser(u);
        setLoading(false);
      },
    }),
    [user, loading, recovery]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return ctx;
}
