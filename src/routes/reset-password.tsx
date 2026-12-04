import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { parseRecoveryParams } from "@/lib/auth-recovery";
import { useSettings } from "@/lib/app-settings";
import { resetCopy } from "@/lib/reset-copy";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { ForgotPassword } from "@/components/ForgotPassword";
import { accountError } from "@/lib/account-errors";
import { ROUTE_SEO } from "@/lib/seo";
export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Восстановление пароля — Digital Tutor" },
      {
        name: "description",
        content: "Безопасная смена забытого пароля Digital Tutor по ссылке из письма.",
      },
      { property: "og:title", content: "Восстановление пароля — Digital Tutor" },
      {
        property: "og:description",
        content: "Установите новый пароль для своего аккаунта Digital Tutor.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});
function ResetPasswordPage() {
  const { user, recovery, loading, startRecovery, finishRecovery, setLocalUser } = useAuth();
  const { settings, t } = useSettings();
  const copy = resetCopy(settings.language);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [done, setDone] = useState(false);
  const [retry, setRetry] = useState(false);
  const [error, setError] = useState("");
  const handledTokenRef = useRef<string>("");
  const invalidMsgRef = useRef(copy.invalid);
  invalidMsgRef.current = copy.invalid;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const parsed = parseRecoveryParams(
      window.location.search,
      window.location.hash,
      window.location.pathname,
    );
    if (parsed.hasError && !recovery) {
      setError(invalidMsgRef.current);
      return;
    }

    const hasExchangeableToken = Boolean(
      (parsed.tokenHash && parsed.type === "recovery") ||
      parsed.code ||
      (parsed.accessToken && parsed.refreshToken && parsed.type === "recovery"),
    );
    if (!hasExchangeableToken || recovery) return;
    if (handledTokenRef.current === parsed.fingerprint) return;
    handledTokenRef.current = parsed.fingerprint;

    setVerifyingToken(true);
    setError("");

    const resolveSession = async () => {
      try {
        if (parsed.tokenHash && parsed.type === "recovery") {
          const { data, error: verifyErr } = await supabase.auth.verifyOtp({
            token_hash: parsed.tokenHash,
            type: "recovery",
          });
          if (verifyErr || !data.user) {
            setError(invalidMsgRef.current);
            return;
          }
          setLocalUser(data.user);
          startRecovery(data.user.id);
          window.history.replaceState({}, document.title, "/reset-password");
          return;
        }

        if (parsed.code) {
          const { data, error: codeErr } = await supabase.auth.exchangeCodeForSession(parsed.code);
          if (codeErr || !data.user) {
            setError(invalidMsgRef.current);
            return;
          }
          setLocalUser(data.user);
          startRecovery(data.user.id);
          window.history.replaceState({}, document.title, "/reset-password");
          return;
        }

        if (parsed.accessToken && parsed.refreshToken && parsed.type === "recovery") {
          const { data, error: sessErr } = await supabase.auth.setSession({
            access_token: parsed.accessToken,
            refresh_token: parsed.refreshToken,
          });
          if (sessErr || !data.user) {
            setError(invalidMsgRef.current);
            return;
          }
          setLocalUser(data.user);
          startRecovery(data.user.id);
          window.history.replaceState({}, document.title, "/reset-password");
        }
      } catch {
        setError(invalidMsgRef.current);
      } finally {
        setVerifyingToken(false);
      }
    };

    void resolveSession();
  }, [recovery, startRecovery, setLocalUser]);

  const isChecking = loading || verifyingToken;
  // type=recovery is consumed by Cloud Auth; only its verified recovery event authorizes this form.
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!user || !recovery) {
      setError(copy.invalid);
      return;
    }
    if (password.length < 6) {
      setError(t("auth_short_password"));
      return;
    }
    if (password !== confirm) {
      setError(copy.mismatch);
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      const signedOut = await supabase.auth.signOut();
      if (signedOut.error) throw signedOut.error;
      finishRecovery();
      setDone(true);
      setPassword("");
      setConfirm("");
    } catch (error) {
      setError(accountError(error, settings.language));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
      <SEO
        title={ROUTE_SEO.resetPassword[settings.language].title}
        description={ROUTE_SEO.resetPassword[settings.language].description}
        path="/reset-password"
        noIndex
      />
      <section className="w-full max-w-md rounded-2xl bg-surface p-7 ring-1 ring-border">
        <Link to="/" className="font-display text-lg font-bold">
          Digital Tutor
        </Link>
        <div className="mt-6">
          {retry ? (
            <ForgotPassword email={user?.email ?? ""} onBack={() => setRetry(false)} />
          ) : (
            <>
              <h1 className="font-display text-2xl font-extrabold">{copy.newTitle}</h1>
              {isChecking ? (
                <p className="mt-4 text-sm text-muted-foreground">{copy.checking}</p>
              ) : done ? (
                <>
                  <p role="status" className="mt-4 text-sm">
                    {copy.done}
                  </p>
                  <Button asChild className="mt-6 w-full">
                    <Link to="/auth">{copy.back}</Link>
                  </Button>
                </>
              ) : !user || !recovery ? (
                <>
                  <p role="alert" className="mt-4 text-sm text-muted-foreground">
                    {copy.invalid}
                  </p>
                  <Button className="mt-6 w-full" onClick={() => setRetry(true)}>
                    {copy.send}
                  </Button>
                </>
              ) : (
                <form onSubmit={submit} className="mt-6 space-y-4">
                  <input
                    aria-label={copy.newPh}
                    placeholder={copy.newPh}
                    autoComplete="new-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
                  />
                  <input
                    aria-label={copy.confirm}
                    placeholder={copy.confirm}
                    autoComplete="new-password"
                    type="password"
                    required
                    minLength={6}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
                  />
                  {error && (
                    <p role="alert" className="text-sm text-destructive">
                      {error}
                    </p>
                  )}
                  <Button
                    className="h-11 w-full bg-accent text-accent-foreground hover:bg-accent/90"
                    disabled={busy}
                    type="submit"
                  >
                    {copy.save}
                  </Button>
                </form>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
