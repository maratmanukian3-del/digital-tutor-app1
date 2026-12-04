import "./dev-refresh.js";
import "./clean-slate";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { parseRecoveryParams } from "./auth-recovery";

type Ctx = {
  user: User | null;
  loading: boolean;
  recovery: boolean;
  startRecovery: (userId: string) => void;
  finishRecovery: () => void;
  setLocalUser: (user: User | null) => void;
};

const AuthContext = createContext<Ctx | null>(null);

function hasRecoveryParam(): boolean {
  if (typeof window === "undefined") return false;
  return parseRecoveryParams(window.location.search, window.location.hash, window.location.pathname)
    .hasRecoverySignal;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    let active = true;

    const loadUser = async () => {
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const sessionUser = sessionData.session?.user ?? null;
        if (!sessionUser) {
          if (active) {
            setUser(null);
            setRecovery(false);
          }
          return;
        }

        const { data, error } = await supabase.auth.getUser();
        if (!active) return;

        if (error) {
          const msg = (error.message || "").toLowerCase();
          const status = "status" in error ? Number((error as { status?: unknown }).status) : 0;
          const isAuthRejection =
            error.name === "AuthSessionMissingError" ||
            status === 401 ||
            status === 403 ||
            msg.includes("jwt") ||
            msg.includes("token") ||
            msg.includes("user from sub claim") ||
            msg.includes("not found");

          if (!isAuthRejection) {
            setUser(sessionUser);
            sessionStorage.setItem("tutorflow.unlocked", sessionUser.id);
            localStorage.setItem("digital-tutor.returning-account", "true");
            return;
          }

          if (error.name !== "AuthSessionMissingError") {
            console.error("[Auth] Failed to load user:", error.message);
            void supabase.auth.signOut().catch(() => undefined);
            sessionStorage.removeItem("tutorflow.unlocked");
          }
          setUser(null);
          setRecovery(false);
        } else {
          setUser(data.user);
          if (data.user) {
            sessionStorage.setItem("tutorflow.unlocked", data.user.id);
            localStorage.setItem("digital-tutor.returning-account", "true");
            if (hasRecoveryParam()) {
              sessionStorage.setItem("digital-tutor.recovery", data.user.id);
            }
          }
          setRecovery(
            Boolean(
              data.user &&
              (hasRecoveryParam() ||
                sessionStorage.getItem("digital-tutor.recovery") === data.user.id),
            ),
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

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "PASSWORD_RECOVERY" && session) {
        sessionStorage.setItem("digital-tutor.recovery", session.user.id);
        setUser(session.user);
        setRecovery(true);
        setLoading(false);
        return;
      }

      if (event === "SIGNED_OUT") {
        sessionStorage.removeItem("digital-tutor.recovery");
        setUser(null);
        setRecovery(false);
        setLoading(false);
        return;
      }

      if (
        event === "TOKEN_REFRESHED" ||
        event === "INITIAL_SESSION" ||
        event === "SIGNED_IN" ||
        event === "USER_UPDATED"
      ) {
        const u = session?.user ?? null;
        setUser(u);
        if (u) {
          sessionStorage.setItem("tutorflow.unlocked", u.id);
          localStorage.setItem("digital-tutor.returning-account", "true");
          if (hasRecoveryParam()) {
            sessionStorage.setItem("digital-tutor.recovery", u.id);
            setRecovery(true);
          }
        }
        if (u || !hasRecoveryParam()) {
          setLoading(false);
        }
      }
    });

    void loadUser();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const startRecovery = useCallback((userId: string) => {
    sessionStorage.setItem("digital-tutor.recovery", userId);
    setRecovery(true);
    setLoading(false);
  }, []);

  const finishRecovery = useCallback(() => {
    sessionStorage.removeItem("digital-tutor.recovery");
    setRecovery(false);
  }, []);

  const setLocalUser = useCallback((u: User | null) => {
    setUser(u);
    setLoading(false);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      recovery,
      startRecovery,
      finishRecovery,
      setLocalUser,
    }),
    [user, loading, recovery, startRecovery, finishRecovery, setLocalUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return ctx;
}
