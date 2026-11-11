import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { useSettings } from "@/lib/app-settings";
import { useAccount } from "@/lib/account";
import { useProfile } from "@/lib/profile";
import { Button } from "@/components/ui/button";
import { ForgotPassword } from "./ForgotPassword";
import { resetCopy } from "@/lib/reset-copy";
import { timeZoneForCity } from "@/lib/timezones";
import { accountError } from "@/lib/account-errors";
import { Eye, EyeOff } from "lucide-react";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent";

function Shell({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4 py-8">
      <button
        aria-label="close"
        onClick={onClose}
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
      />
      <div className="relative max-h-full w-full max-w-md overflow-y-auto rounded-3xl bg-surface p-7 ring-1 ring-border">
        {children}
      </div>
    </div>
  );
}

/** Окно входа / регистрации и первичного заполнения профиля */
export function AuthDialog({ onClose, initialMode }: { onClose: () => void; initialMode?: "in" | "up" }) {
  const { t, settings } = useSettings();
  const { account, signUp, signIn, markOnboarded } = useAccount();

  const { profile, update, loaded } = useProfile();
  const navigate = useNavigate();
  const router = useRouter();

  const copy = resetCopy(settings.language);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [forgot, setForgot] = useState(false);
  const [step, setStep] = useState<"auth" | "onboarding">("auth");
  const [mode, setMode] = useState<"in" | "up">(initialMode ?? (account ? "in" : "up"));
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState(account?.email ?? "");
  const [password, setPassword] = useState("");
  const [policy, setPolicy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    fullName: profile.fullName,
    subject: profile.subject,
    age: profile.age ? String(profile.age) : "",
    city: profile.city,
    phone: profile.phone,
    bio: profile.bio,
  });
  useEffect(() => {
    if (step !== "onboarding" || !loaded) return;
    setForm({ fullName: profile.fullName, subject: profile.subject, age: profile.age ? String(profile.age) : "", city: profile.city, phone: profile.phone, bio: profile.bio });
  }, [step, loaded]);

  const finish = async () => {
    // Keep the dialog covering the landing until the destination commits.
    await router.preloadRoute({ to: "/dashboard" });
    await navigate({ to: "/dashboard" });
  };

  const needPassword = true;

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null); setMessage("");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError(t("auth_invalid_email"));
    if (mode === "up" && password.length < 6) return setError(t("auth_short_password"));
    if (mode === "up" && !policy) return setError(t("auth_policy_required"));
    setBusy(true);
    try {
      if (mode === "up") {
        const signedIn = await signUp(email.trim(), password);
        if (!signedIn) { setMessage(copy.verify); return; }
        setStep("onboarding");
      } else {
        const onboarded = await signIn(email.trim(), password);
        if (onboarded) await finish();
        else setStep("onboarding");
      }
    } catch (error) { setError(accountError(error, settings.language)); }
    finally { setBusy(false); }
  };

  const submitOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.age.trim() || !form.phone.trim()) {
      return setError(t("onb_required"));
    }
    setBusy(true); setError(null);
    try {
    await update({
      fullName: form.fullName.trim(),
      subject: form.subject.trim(),
      age: Number(form.age) || 0,
      city: form.city.trim(),
      phone: form.phone.trim(),
      bio: form.bio.trim(),
      email,
      teachingSince: profile.teachingSince || new Date().toISOString().slice(0, 10),
    });
    void timeZoneForCity(form.city);
    await markOnboarded(); await finish();
    } catch (error) { setError(accountError(error, settings.language)); }
    finally { setBusy(false); }
  };

  if (forgot) return <Shell onClose={onClose}><ForgotPassword email={email} onBack={() => setForgot(false)} /></Shell>;

  if (step === "onboarding") {
    return (
      <Shell onClose={onClose}>
        <h2 className="font-display text-2xl font-extrabold">{t("onb_title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("onb_sub")}</p>
        <form onSubmit={submitOnboarding} className="mt-6 grid gap-3 sm:grid-cols-2">
          {(
            [
              ["fullName", t("p_fullname"), true],
              ["subject", t("p_subject"), false],
              ["age", t("p_age"), true],
              ["city", t("p_city"), false],
              ["phone", t("p_phone"), true],
            ] as const
          ).map(([key, label, req]) => (
            <label key={key} className="block">
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {label} {req ? <span className="text-accent">· {t("p_required")}</span> : null}
              </span>
              <input
                className={inputClass}
                inputMode={key === "age" ? "numeric" : undefined}
                value={form[key]}
                onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              />
            </label>
          ))}
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t("p_bio")}
            </span>
            <textarea
              rows={3}
              className={inputClass}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            />
          </label>
          {error ? <p className="text-xs text-destructive sm:col-span-2">{error}</p> : null}
          <Button
            type="submit"
            disabled={busy || !loaded}
            className="rounded-xl bg-accent px-4 py-3 text-sm font-bold text-accent-foreground sm:col-span-2"
          >
            {t("onb_save")}
          </Button>
        </form>
      </Shell>
    );
  }

  return (
    <Shell onClose={onClose}>
      <h2 className="font-display text-2xl font-extrabold">
        {mode === "in" ? t("auth_signin_title") : t("auth_signup_title")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("auth_sub")}</p>

      <form onSubmit={submitAuth} className="mt-6 space-y-3">
        <input
          type="email"
          aria-label={t("auth_email")}
          required
          autoComplete="email"
          className={inputClass}
          placeholder={t("auth_email")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {needPassword ? (
          <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            aria-label={t("auth_password")}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            required
            className={`${inputClass} pr-12`}
            placeholder={t("auth_password")}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Button type="button" variant="ghost" size="icon" aria-label={showPassword ? copy.hidePassword : copy.showPassword} title={showPassword ? copy.hidePassword : copy.showPassword} aria-pressed={showPassword} onClick={() => setShowPassword((value) => !value)} className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground">
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Button>
          </div>
        ) : null}

        {mode === "up" ? (
          <label className="flex items-start gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={policy}
              onChange={(e) => setPolicy(e.target.checked)}
              className="mt-0.5 size-4 accent-current"
            />
            <span>{t("auth_policy")}</span>
          </label>
        ) : null}
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
        {message && <p role="status" className="text-sm text-foreground">{message}</p>}
        <Button
          disabled={busy}
          type="submit"
          className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-bold text-accent-foreground"
        >
          {mode === "in" ? t("auth_signin") : t("auth_signup")}
        </Button>
      </form>

      {mode === "in" && <Button variant="link" className="mt-2 w-full text-muted-foreground" onClick={() => setForgot(true)}>{copy.forgot}</Button>}
      <Button variant="link"
        onClick={() => {
          setMode(mode === "in" ? "up" : "in");
          setShowPassword(false);
          setError(null); setMessage("");
        }}
        className="mt-4 w-full text-center text-xs text-muted-foreground hover:text-foreground"
      >
        {mode === "in" ? t("auth_no") : t("auth_have")}
      </Button>
    </Shell>
  );
}
