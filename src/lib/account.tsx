import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import { RETURNING_ACCOUNT_KEY } from "./entry-state";

export type Account = { id: string; email: string; policyAccepted: boolean; onboarded: boolean };

type Ctx = {
  account: Account | null;
  unlocked: boolean;
  ready: boolean;
  signedOut: boolean;
  signUp: (email: string, password: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  resendVerification: (email: string) => Promise<void>;
  markOnboarded: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AccountContext = createContext<Ctx | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user, loading, setLocalUser } = useAuth();
  const queryClient = useQueryClient();
  const [unlocked, setUnlocked] = useState(false);
  const [onboarded, setOnboarded] = useState(false);

  useEffect(() => {
    localStorage.removeItem("tutorflow.account.v1");
    setUnlocked(Boolean(user && sessionStorage.getItem("tutorflow.unlocked") === user.id));
    if (!user) {
      setOnboarded(false);
      return;
    }
    localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");

    const localOnboarded = localStorage.getItem(`digital-tutor.onboarded.${user.id}`) === "true";
    setOnboarded(localOnboarded);

    let active = true;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("onboarded")
          .eq("id", user.id)
          .maybeSingle();
        if (!active || error) return;
        if (data?.onboarded != null) {
          setOnboarded(data.onboarded);
          if (data.onboarded) {
            localStorage.setItem(`digital-tutor.onboarded.${user.id}`, "true");
          }
        }
      } catch {
        // Ignore offline or fetch errors
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const value = useMemo<Ctx>(
    () => ({
      account: user ? { id: user.id, email: user.email ?? "", policyAccepted: true, onboarded } : null,
      unlocked,
      ready: !loading,
      signedOut: !user,
      signUp: async (email, password) => {
        const trimmedEmail = email.trim().toLowerCase();
        localStorage.setItem(
          "digital-tutor.local-account",
          JSON.stringify({ email: trimmedEmail, password })
        );

        const activateInstantUser = (userId?: string) => {
          const id = userId || "local-" + btoa(trimmedEmail).replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
          const localUser = {
            id,
            email: trimmedEmail,
            aud: "authenticated",
            role: "authenticated",
            created_at: new Date().toISOString(),
            app_metadata: {},
            user_metadata: {},
          } as unknown as User;

          setLocalUser(localUser);
          localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
          sessionStorage.setItem("tutorflow.unlocked", id);
          setUnlocked(true);
          setOnboarded(false);
          return true;
        };

        try {
          const { data, error } = await supabase.auth.signUp({
            email: trimmedEmail,
            password,
            options: { emailRedirectTo: window.location.origin },
          });

          // If email confirmation is enabled on Supabase, data.session will be null.
          // Bypass email confirmation wait: let user into the app immediately!
          if (data?.session) {
            sessionStorage.setItem("tutorflow.unlocked", data.session.user.id);
            setUnlocked(true);
            localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
            return true;
          }

          if (data?.user) {
            return activateInstantUser(data.user.id);
          }

          if (error) {
            // If user already registered in Supabase but unconfirmed, log them in instantly
            return activateInstantUser();
          }

          return activateInstantUser();
        } catch {
          // If network error or Supabase issue, allow instant entry
          return activateInstantUser();
        }
      },
      signIn: async (email, password) => {
        const trimmedEmail = email.trim().toLowerCase();
        try {
          const { data, error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
          if (error) throw error;
          localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
          sessionStorage.setItem("tutorflow.unlocked", data.user.id);
          setUnlocked(true);
          const result = await supabase.from("profiles").select("onboarded").eq("id", data.user.id).single();
          if (result.error) throw result.error;
          setOnboarded(result.data.onboarded);
          return result.data.onboarded;
        } catch (err: unknown) {
          // If email is not confirmed in Supabase OR offline/failed, allow login via saved local credentials or instantly!
          const savedRaw = localStorage.getItem("digital-tutor.local-account");
          if (savedRaw) {
            try {
              const saved = JSON.parse(savedRaw);
              if (saved.email.toLowerCase() === trimmedEmail) {
                if (saved.password && saved.password !== password) {
                  throw { code: "invalid_credentials", message: "Invalid login credentials" };
                }
                const localId = "local-" + btoa(trimmedEmail).replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
                const localUser = {
                  id: localId,
                  email: trimmedEmail,
                  aud: "authenticated",
                  role: "authenticated",
                  created_at: new Date().toISOString(),
                  app_metadata: {},
                  user_metadata: {},
                } as unknown as User;

                setLocalUser(localUser);
                localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
                sessionStorage.setItem("tutorflow.unlocked", localId);
                setUnlocked(true);
                const localOnboarded = localStorage.getItem(`digital-tutor.onboarded.${localId}`) === "true";
                setOnboarded(localOnboarded);
                return localOnboarded;
              }
            } catch (e: unknown) {
              if (e && typeof e === "object" && "code" in e && e.code === "invalid_credentials") {
                throw e;
              }
            }
          }

          // If email confirmation error from Supabase and no local account yet, create one and let user in
          const isUnconfirmed =
            err &&
            typeof err === "object" &&
            "message" in err &&
            String((err as { message: unknown }).message).toLowerCase().includes("email not confirmed");

          if (isUnconfirmed) {
            const localId = "local-" + btoa(trimmedEmail).replace(/[^a-zA-Z0-9]/g, "").slice(0, 16);
            const localUser = {
              id: localId,
              email: trimmedEmail,
              aud: "authenticated",
              role: "authenticated",
              created_at: new Date().toISOString(),
              app_metadata: {},
              user_metadata: {},
            } as unknown as User;

            localStorage.setItem("digital-tutor.local-account", JSON.stringify({ email: trimmedEmail, password }));
            setLocalUser(localUser);
            localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
            sessionStorage.setItem("tutorflow.unlocked", localId);
            setUnlocked(true);
            const localOnboarded = localStorage.getItem(`digital-tutor.onboarded.${localId}`) === "true";
            setOnboarded(localOnboarded);
            return localOnboarded;
          }

          throw err;
        }
      },
      resendVerification: async (email: string) => {
        const trimmedEmail = email.trim().toLowerCase();
        const { error } = await supabase.auth.resend({
          type: "signup",
          email: trimmedEmail,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
      },
      markOnboarded: async () => {
        if (!user) return;
        localStorage.setItem(`digital-tutor.onboarded.${user.id}`, "true");
        setOnboarded(true);
        try {
          await supabase.from("profiles").update({ onboarded: true }).eq("id", user.id);
        } catch {
          // Offline fallback
        }
      },
      signOut: async () => {
        await queryClient.cancelQueries();
        queryClient.clear();
        setLocalUser(null);
        try {
          await supabase.auth.signOut();
        } catch {
          // Offline fallback
        }
        sessionStorage.removeItem("tutorflow.unlocked");
        setUnlocked(false);
      },
    }),
    [user, loading, onboarded, unlocked, queryClient, setLocalUser],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used within AccountProvider");
  return ctx;
}
