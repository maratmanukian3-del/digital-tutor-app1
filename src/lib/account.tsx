import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import { generateProfileId, isAdminEmail } from "./admin-logic";
import {
  DIRECTORY_UPDATED_EVENT,
  fetchUserDirectoryStatus,
  getLocalUserStatus,
  syncUserWithDirectory,
} from "./directory-client";
import { RETURNING_ACCOUNT_KEY } from "./entry-state";

export type Account = {
  id: string;
  profileId: string;
  email: string;
  policyAccepted: boolean;
  onboarded: boolean;
  isAdmin: boolean;
  banned: boolean;
  banReason: string;
};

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
  const [banned, setBanned] = useState(false);
  const [banReason, setBanReason] = useState("");
  const [profileId, setProfileId] = useState("");

  const userId = user?.id;
  const userEmail = user?.email;

  useEffect(() => {
    localStorage.removeItem("tutorflow.account.v1");
    setUnlocked(Boolean(userId && sessionStorage.getItem("tutorflow.unlocked") === userId));
    if (!userId) {
      setOnboarded(false);
      setBanned(false);
      setBanReason("");
      setProfileId("");
      return;
    }
    localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");

    const localOnboarded = localStorage.getItem(`digital-tutor.onboarded.${userId}`) === "true";
    setOnboarded(localOnboarded);
    const defaultPid = generateProfileId(userId);
    setProfileId(defaultPid);

    const localDir = getLocalUserStatus(userId, userEmail);
    if (localDir) {
      setProfileId(localDir.profileId || defaultPid);
      setBanned(Boolean(localDir.banned && !isAdminEmail(userEmail)));
      setBanReason(localDir.banReason ?? "");
    } else {
      setBanned(false);
      setBanReason("");
    }

    let active = true;
    const syncStatus = async () => {
      if (userEmail) {
        const synced = await syncUserWithDirectory({
          userId,
          email: userEmail,
        });
        if (!active) return;
        setProfileId(synced.profileId || defaultPid);
        setBanned(Boolean(synced.banned && !isAdminEmail(userEmail)));
        setBanReason(synced.banReason ?? "");
      } else {
        const fetched = await fetchUserDirectoryStatus(userId, userEmail);
        if (!active || !fetched) return;
        setProfileId(fetched.profileId || defaultPid);
        setBanned(Boolean(fetched.banned));
        setBanReason(fetched.banReason ?? "");
      }
    };

    void syncStatus();

    const onDirUpdate = () => {
      const latest = getLocalUserStatus(userId, userEmail);
      if (latest) {
        setProfileId(latest.profileId || defaultPid);
        setBanned(Boolean(latest.banned && !isAdminEmail(userEmail)));
        setBanReason(latest.banReason ?? "");
      } else {
        void syncStatus();
      }
    };

    window.addEventListener(DIRECTORY_UPDATED_EVENT, onDirUpdate);
    window.addEventListener("focus", onDirUpdate);

    void (async () => {
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("onboarded")
          .eq("id", userId)
          .maybeSingle();
        if (!active || error) return;
        if (data?.onboarded != null) {
          setOnboarded(data.onboarded);
          if (data.onboarded) {
            localStorage.setItem(`digital-tutor.onboarded.${userId}`, "true");
          }
        }
      } catch {
        // Ignore offline or fetch errors
      }
    })();
    return () => {
      active = false;
      window.removeEventListener(DIRECTORY_UPDATED_EVENT, onDirUpdate);
      window.removeEventListener("focus", onDirUpdate);
    };
  }, [userId, userEmail]);

  const value = useMemo<Ctx>(
    () => ({
      account: user
        ? {
            id: user.id,
            profileId: profileId || generateProfileId(user.id),
            email: user.email ?? "",
            policyAccepted: true,
            onboarded,
            isAdmin: isAdminEmail(user.email),
            banned,
            banReason,
          }
        : null,
      unlocked,
      ready: !loading,
      signedOut: !user,
      signUp: async (email, password) => {
        const trimmedEmail = email.trim().toLowerCase();
        localStorage.setItem(
          "digital-tutor.local-account",
          JSON.stringify({ email: trimmedEmail, password }),
        );

        const activateInstantUser = (userId?: string) => {
          const id =
            userId ||
            "local-" +
              btoa(trimmedEmail)
                .replace(/[^a-zA-Z0-9]/g, "")
                .slice(0, 16);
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
            return activateInstantUser();
          }

          return activateInstantUser();
        } catch {
          return activateInstantUser();
        }
      },
      signIn: async (email, password) => {
        const trimmedEmail = email.trim().toLowerCase();
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password,
          });
          if (error) throw error;
          localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
          sessionStorage.setItem("tutorflow.unlocked", data.user.id);
          setUnlocked(true);
          const result = await supabase
            .from("profiles")
            .select("onboarded")
            .eq("id", data.user.id)
            .single();
          if (result.error) throw result.error;
          setOnboarded(result.data.onboarded);
          return result.data.onboarded;
        } catch (err: unknown) {
          const savedRaw = localStorage.getItem("digital-tutor.local-account");
          if (savedRaw) {
            try {
              const saved = JSON.parse(savedRaw);
              if (saved.email.toLowerCase() === trimmedEmail) {
                if (saved.password && saved.password !== password) {
                  throw { code: "invalid_credentials", message: "Invalid login credentials" };
                }
                const localId =
                  "local-" +
                  btoa(trimmedEmail)
                    .replace(/[^a-zA-Z0-9]/g, "")
                    .slice(0, 16);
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
                const localOnboarded =
                  localStorage.getItem(`digital-tutor.onboarded.${localId}`) === "true";
                setOnboarded(localOnboarded);
                return localOnboarded;
              }
            } catch (e: unknown) {
              if (e && typeof e === "object" && "code" in e && e.code === "invalid_credentials") {
                throw e;
              }
            }
          }

          const isUnconfirmed =
            err &&
            typeof err === "object" &&
            "message" in err &&
            String((err as { message: unknown }).message)
              .toLowerCase()
              .includes("email not confirmed");

          if (isUnconfirmed) {
            const localId =
              "local-" +
              btoa(trimmedEmail)
                .replace(/[^a-zA-Z0-9]/g, "")
                .slice(0, 16);
            const localUser = {
              id: localId,
              email: trimmedEmail,
              aud: "authenticated",
              role: "authenticated",
              created_at: new Date().toISOString(),
              app_metadata: {},
              user_metadata: {},
            } as unknown as User;

            localStorage.setItem(
              "digital-tutor.local-account",
              JSON.stringify({ email: trimmedEmail, password }),
            );
            setLocalUser(localUser);
            localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
            sessionStorage.setItem("tutorflow.unlocked", localId);
            setUnlocked(true);
            const localOnboarded =
              localStorage.getItem(`digital-tutor.onboarded.${localId}`) === "true";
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
        setBanned(false);
        setBanReason("");
      },
    }),
    [user, loading, onboarded, unlocked, profileId, banned, banReason, queryClient, setLocalUser],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used within AccountProvider");
  return ctx;
}
