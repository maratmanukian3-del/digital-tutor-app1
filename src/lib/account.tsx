import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase, isSupabaseCloudConfigured } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import { generateProfileId, isAdminEmail } from "./admin-logic";
import { isEmailNotConfirmedError } from "./auth-validation";
import {
  DIRECTORY_UPDATED_EVENT,
  fetchUserDirectoryStatus,
  getLocalUserStatus,
  syncUserWithDirectory,
  removeLocalDirectoryUser,
} from "./directory-client";
import { RETURNING_ACCOUNT_KEY } from "./entry-state";
import { clearAllStudentFiles } from "./file-storage";
import {
  forgetRememberedEmail,
  getRememberedEmails,
  recordRememberedEmail,
} from "./remembered-accounts";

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
  onboardedReady: boolean;
  signedOut: boolean;
  signUp: (email: string, password: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<boolean>;
  markOnboarded: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

const AccountContext = createContext<Ctx | null>(null);

export function hasResolvedOnboardedProfile(
  row: { onboarded?: boolean | null; profile?: unknown } | null | undefined,
): boolean {
  if (!row) return false;
  if (row.onboarded) return true;
  if (row.profile && typeof row.profile === "object") {
    const p = row.profile as Record<string, unknown>;
    if (String(p.fullName ?? "").trim() || String(p.phone ?? "").trim()) {
      return true;
    }
  }
  return false;
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const { user, loading, setLocalUser } = useAuth();
  const queryClient = useQueryClient();
  const [unlocked, setUnlocked] = useState(false);
  const [onboarded, setOnboarded] = useState(false);
  const [onboardedReady, setOnboardedReady] = useState(true);
  const [banned, setBanned] = useState(false);
  const [banReason, setBanReason] = useState("");
  const [profileId, setProfileId] = useState("");

  const userId = user?.id;
  const userEmail = user?.email;

  useEffect(() => {
    localStorage.removeItem("tutorflow.account.v1");
    localStorage.removeItem("digital-tutor.local-account");
    setUnlocked(Boolean(userId && sessionStorage.getItem("tutorflow.unlocked") === userId));
    if (!userId) {
      setOnboarded(false);
      setOnboardedReady(true);
      setBanned(false);
      setBanReason("");
      setProfileId("");
      return;
    }
    localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
    if (userEmail) {
      recordRememberedEmail(userEmail);
    }

    const localOnboarded = localStorage.getItem(`digital-tutor.onboarded.${userId}`) === "true";
    setOnboarded(localOnboarded);
    setOnboardedReady(localOnboarded);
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
          .select("onboarded, profile")
          .eq("id", userId)
          .maybeSingle();
        if (!active) return;
        if (!error && data) {
          const resolved = hasResolvedOnboardedProfile(data);
          if (resolved) {
            setOnboarded(true);
            localStorage.setItem(`digital-tutor.onboarded.${userId}`, "true");
          } else if (data.onboarded != null) {
            setOnboarded(Boolean(data.onboarded));
          }
        }
      } catch {
        // Ignore offline or fetch errors
      } finally {
        if (active) setOnboardedReady(true);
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
      onboardedReady: !user || onboardedReady,
      signedOut: !user,
      signUp: async (email, password) => {
        const trimmedEmail = email.trim().toLowerCase();

        if (isSupabaseCloudConfigured()) {
          let instantRegistered = false;
          try {
            const resp = await fetch("/api/auth", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "register", email: trimmedEmail, password }),
            });
            const body = (await resp.json().catch(() => null)) as {
              ok?: boolean;
              mode?: string;
              fallback?: boolean;
              code?: string;
              error?: string;
            } | null;

            if (resp.status === 409 || body?.code === "user_already_exists") {
              throw { code: "user_already_exists", message: "User already registered" };
            }
            if (!resp.ok && body?.code) {
              throw { code: body.code, message: body.error || "Sign up failed" };
            }
            if (resp.ok && body?.ok && body.mode === "instant") {
              instantRegistered = true;
            }
          } catch (err) {
            if (
              err &&
              typeof err === "object" &&
              "code" in err &&
              typeof (err as { code?: unknown }).code === "string"
            ) {
              throw err;
            }
            // Fall through to Supabase client signup if /api/auth is unavailable on a static host
          }

          if (instantRegistered) {
            const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
              email: trimmedEmail,
              password,
            });
            if (loginError) throw loginError;
            if (!loginData?.session) {
              throw new Error("Sign up failed");
            }
            sessionStorage.setItem("tutorflow.unlocked", loginData.session.user.id);
            setUnlocked(true);
            localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
            recordRememberedEmail(loginData.session.user.email || trimmedEmail);
            setOnboarded(false);
            setOnboardedReady(true);
            return true;
          }
        }

        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });

        if (error) {
          throw error;
        }

        // Supabase returns a user with empty identities[] when registering an already existing email
        if (
          data?.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          throw { code: "user_already_exists", message: "User already registered" };
        }

        if (data?.session) {
          sessionStorage.setItem("tutorflow.unlocked", data.session.user.id);
          setUnlocked(true);
          localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
          recordRememberedEmail(data.session.user.email || trimmedEmail);
          setOnboarded(false);
          setOnboardedReady(true);
          return true;
        }

        if (data?.user) {
          // Try server password-verified confirmation if Supabase returned an unconfirmed user
          try {
            const confirmResp = await fetch("/api/auth", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "confirm-unconfirmed",
                email: trimmedEmail,
                password,
              }),
            });
            const confirmBody = (await confirmResp.json().catch(() => null)) as {
              confirmed?: boolean;
            } | null;
            if (confirmResp.ok && confirmBody?.confirmed) {
              const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword(
                {
                  email: trimmedEmail,
                  password,
                },
              );
              if (!loginError && loginData?.session) {
                sessionStorage.setItem("tutorflow.unlocked", loginData.session.user.id);
                setUnlocked(true);
                localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
                recordRememberedEmail(loginData.session.user.email || trimmedEmail);
                setOnboarded(false);
                setOnboardedReady(true);
                return true;
              }
            }
          } catch {
            // Ignore network error and fall through
          }
          throw { code: "email_not_confirmed", message: "Email not confirmed" };
        }

        throw new Error("Sign up failed");
      },
      signIn: async (email, password) => {
        const trimmedEmail = email.trim().toLowerCase();
        setOnboardedReady(false);
        try {
          let { data, error } = await supabase.auth.signInWithPassword({
            email: trimmedEmail,
            password,
          });

          if (error && isEmailNotConfirmedError(error)) {
            const confirmResp = await fetch("/api/auth", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "confirm-unconfirmed",
                email: trimmedEmail,
                password,
              }),
            }).catch(() => null);
            const confirmBody = confirmResp
              ? ((await confirmResp.json().catch(() => null)) as {
                  confirmed?: boolean;
                  code?: string;
                } | null)
              : null;
            if (confirmResp?.status === 401) {
              throw { code: "invalid_credentials", message: "Invalid login credentials" };
            }
            if (confirmResp?.ok && confirmBody?.confirmed) {
              const retried = await supabase.auth.signInWithPassword({
                email: trimmedEmail,
                password,
              });
              data = retried.data;
              error = retried.error;
            }
          }

          if (error) throw error;
          if (!data?.user) {
            throw { code: "invalid_credentials", message: "Invalid login credentials" };
          }
          localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
          recordRememberedEmail(data.user.email || trimmedEmail);
          sessionStorage.setItem("tutorflow.unlocked", data.user.id);
          setUnlocked(true);
          const result = await supabase
            .from("profiles")
            .select("onboarded, profile")
            .eq("id", data.user.id)
            .maybeSingle();
          const isOnboarded = Boolean(
            hasResolvedOnboardedProfile(result.data) ||
            localStorage.getItem(`digital-tutor.onboarded.${data.user.id}`) === "true",
          );
          if (isOnboarded) {
            localStorage.setItem(`digital-tutor.onboarded.${data.user.id}`, "true");
          }
          setOnboarded(isOnboarded);
          setOnboardedReady(true);
          return isOnboarded;
        } catch (err) {
          setOnboardedReady(true);
          throw err;
        }
      },
      markOnboarded: async () => {
        if (!user) return;
        localStorage.setItem(`digital-tutor.onboarded.${user.id}`, "true");
        setOnboarded(true);
        setOnboardedReady(true);
        try {
          await supabase.from("profiles").upsert({
            id: user.id,
            onboarded: true,
            updated_at: new Date().toISOString(),
          });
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
        setOnboarded(false);
        setOnboardedReady(true);
        setBanned(false);
        setBanReason("");
      },
      deleteAccount: async () => {
        if (!user) return;
        const targetId = user.id;
        const targetEmail = (user.email ?? "").trim().toLowerCase();

        const headers: Record<string, string> = {
          "content-type": "application/json",
        };
        try {
          const { data } = await supabase.auth.getSession();
          const token = data?.session?.access_token;
          if (token) {
            headers["authorization"] = `Bearer ${token}`;
          }
        } catch {
          /* ignore */
        }
        if (targetEmail) {
          headers["x-actor-email"] = targetEmail;
        }

        const resp = await fetch("/api/account", {
          method: "POST",
          headers,
          body: JSON.stringify({ action: "delete-account" }),
        });

        if (!resp.ok) {
          const payload = (await resp.json().catch(() => null)) as { error?: string } | null;
          throw new Error(payload?.error || "Failed to delete account");
        }

        await queryClient.cancelQueries();
        queryClient.clear();
        setLocalUser(null);
        if (isSupabaseCloudConfigured()) {
          try {
            await supabase.auth.stopAutoRefresh();
          } catch {
            /* ignore */
          }
          try {
            for (const key of Object.keys(localStorage)) {
              if (/^sb-.*-auth-token/.test(key)) {
                localStorage.removeItem(key);
              }
            }
          } catch {
            /* ignore */
          }
        } else {
          try {
            await supabase.auth.signOut();
          } catch {
            /* ignore */
          }
        }

        try {
          for (const key of Object.keys(localStorage)) {
            if (
              key.endsWith(`.${targetId}`) ||
              key === `tutorflow.pubviews.${targetId}` ||
              key === "tutorflow.notifications.fired"
            ) {
              localStorage.removeItem(key);
            }
          }

          removeLocalDirectoryUser(targetId, targetEmail, false);
          const remaining = targetEmail
            ? forgetRememberedEmail(targetEmail)
            : getRememberedEmails();
          if (remaining.length === 0) {
            localStorage.removeItem(RETURNING_ACCOUNT_KEY);
          }

          // Clean local mock auth fallback storage if present
          const mockAccountsRaw = localStorage.getItem("digital-tutor.mock-accounts");
          if (mockAccountsRaw) {
            try {
              const accounts = JSON.parse(mockAccountsRaw) as Record<
                string,
                { id?: string; email?: string }
              >;
              for (const [k, acc] of Object.entries(accounts)) {
                if (
                  acc?.id === targetId ||
                  (targetEmail && acc?.email?.toLowerCase() === targetEmail)
                ) {
                  delete accounts[k];
                }
              }
              localStorage.setItem("digital-tutor.mock-accounts", JSON.stringify(accounts));
            } catch {
              /* ignore */
            }
          }
          const mockDbRaw = localStorage.getItem("digital-tutor.mock-db");
          if (mockDbRaw) {
            try {
              const db = JSON.parse(mockDbRaw) as {
                profiles?: Record<string, unknown>;
                user_data?: Record<string, { user_id?: string }>;
              };
              if (db.profiles) {
                delete db.profiles[targetId];
              }
              if (db.user_data) {
                for (const [k, row] of Object.entries(db.user_data)) {
                  if (row?.user_id === targetId || k.startsWith(`${targetId}:`)) {
                    delete db.user_data[k];
                  }
                }
              }
              localStorage.setItem("digital-tutor.mock-db", JSON.stringify(db));
            } catch {
              /* ignore */
            }
          }
          localStorage.removeItem("digital-tutor.mock-session");
        } catch {
          /* ignore */
        }

        sessionStorage.removeItem("tutorflow.unlocked");
        sessionStorage.removeItem("digital-tutor.recovery");
        await clearAllStudentFiles();

        setUnlocked(false);
        setOnboarded(false);
        setOnboardedReady(true);
        setBanned(false);
        setBanReason("");
        setProfileId("");
      },
    }),
    [
      user,
      loading,
      onboarded,
      onboardedReady,
      unlocked,
      profileId,
      banned,
      banReason,
      queryClient,
      setLocalUser,
    ],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used within AccountProvider");
  return ctx;
}
