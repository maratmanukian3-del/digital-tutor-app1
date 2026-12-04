import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSettings } from "@/lib/app-settings";
import { resetCopy } from "@/lib/reset-copy";
import { Button } from "@/components/ui/button";
import { accountError } from "@/lib/account-errors";
export function ForgotPassword({
  email: initialEmail,
  onBack,
}: {
  email: string;
  onBack: () => void;
}) {
  const { settings, t } = useSettings();
  const copy = resetCopy(settings.language);
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSent(true);
    } catch (error) {
      setError(accountError(error, settings.language));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h2 className="font-display text-2xl font-extrabold">{copy.title}</h2>
      <p className="mt-2 text-sm text-muted-foreground">{copy.sub}</p>
      {sent ? (
        <p role="status" className="mt-6 text-sm text-foreground">
          {copy.sent}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input
            aria-label={t("auth_email")}
            type="email"
            required
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth_email")}
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent"
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button
            disabled={busy}
            className="h-11 w-full bg-accent text-accent-foreground hover:bg-accent/90"
            type="submit"
          >
            {copy.send}
          </Button>
        </form>
      )}
      <Button variant="link" className="mt-4 w-full text-muted-foreground" onClick={onBack}>
        {copy.back}
      </Button>
    </>
  );
}
