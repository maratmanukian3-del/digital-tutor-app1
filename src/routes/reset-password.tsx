import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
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
  const { user, recovery, loading, startRecovery, finishRecovery } = useAuth();
  const { settings, t } = useSettings();
  const copy = resetCopy(settings.language);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [done, setDone] = useState(false);
  const [retry, setRetry] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const tokenHash = searchParams.get("token_hash");
    const type = searchParams.get("type");
    const urlError = searchParams.get("error") || hashParams.get("error");
    if (urlError && !recovery) {
      setError(copy.invalid);
      return;
    }
    if (tokenHash && type === "recovery" && !recovery) {
      setVerifyingToken(true);
      void supabase.auth
        .verifyOtp({ token_hash: tokenHash, type: "recovery" })
        .then(({ data, error: verifyErr }) => {
          if (verifyErr || !data.user) {
            setError(copy.invalid);
            return;
          }
          startRecovery(data.user.id);
          window.history.replaceState({}, document.title, "/reset-password");
        })
        .catch(() => setError(copy.invalid))
        .finally(() => setVerifyingToken(false));
    }
  }, [recovery, copy.invalid, startRecovery]);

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
