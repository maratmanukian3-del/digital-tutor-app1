import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import { RETURNING_ACCOUNT_KEY } from "./entry-state";
export type Account = { id: string; email: string; policyAccepted: boolean; onboarded: boolean };
type Ctx = {
 account: Account | null; unlocked: boolean; ready: boolean; signedOut: boolean;
 signUp: (email: string, password: string) => Promise<boolean>;
 signIn: (email: string, password: string) => Promise<boolean>;
 markOnboarded: () => Promise<void>; signOut: () => Promise<void>;
};
const AccountContext = createContext<Ctx | null>(null);
export function AccountProvider({ children }: { children: ReactNode }) {
 const { user, loading } = useAuth();
 const queryClient = useQueryClient();
 const [unlocked, setUnlocked] = useState(false);
 const [onboarded, setOnboarded] = useState(false);
 useEffect(() => {
   // Retire plaintext passwords without using them as cloud credentials.
   localStorage.removeItem("tutorflow.account.v1");
   setUnlocked(Boolean(user && sessionStorage.getItem("tutorflow.unlocked") === user.id));
   setOnboarded(false);
   if (!user) return;
    localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
   let active = true;
   void supabase.from("profiles").select("onboarded").eq("id", user.id).maybeSingle().then(({ data }) => {
     if (active) setOnboarded(data?.onboarded ?? false);
   });
   return () => { active = false; };
 }, [user?.id]);
 const value = useMemo<Ctx>(() => ({
   account: user ? { id: user.id, email: user.email ?? "", policyAccepted: true, onboarded } : null,
   unlocked, ready: !loading, signedOut: !user,
   signUp: async (email, password) => {
     const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
     if (error) throw error;
      localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
     if (data.session) { sessionStorage.setItem("tutorflow.unlocked", data.session.user.id); setUnlocked(true); }
     return Boolean(data.session);
   },
   signIn: async (email, password) => {
     const { data, error } = await supabase.auth.signInWithPassword({ email, password });
     if (error) throw error;
      localStorage.setItem(RETURNING_ACCOUNT_KEY, "true");
     sessionStorage.setItem("tutorflow.unlocked", data.user.id); setUnlocked(true);
     const result = await supabase.from("profiles").select("onboarded").eq("id", data.user.id).single();
     if (result.error) throw result.error;
     setOnboarded(result.data.onboarded);
     return result.data.onboarded;
   },
   markOnboarded: async () => {
     if (!user) return;
     const { error } = await supabase.from("profiles").update({ onboarded: true }).eq("id", user.id);
     if (error) throw error;
     setOnboarded(true);
   },
   signOut: async () => {
     await queryClient.cancelQueries(); queryClient.clear();
     const { error } = await supabase.auth.signOut();
     if (error) throw error;
     sessionStorage.removeItem("tutorflow.unlocked"); setUnlocked(false);
   },
 }), [user, loading, onboarded, unlocked, queryClient]);
 return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
export function useAccount() {
 const ctx = useContext(AccountContext);
 if (!ctx) throw new Error("useAccount must be used within AccountProvider");
 return ctx;
}
