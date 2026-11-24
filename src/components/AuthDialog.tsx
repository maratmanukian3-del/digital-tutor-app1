import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";

import { useSettings } from "@/lib/app-settings";
import { useAccount } from "@/lib/account";
import { useProfile } from "@/lib/profile";
import { Button } from "@/components/ui/button";
import { ForgotPassword } from "./ForgotPassword";
import { resetCopy } from "@/lib/reset-copy";
import { timeZoneForCity } from "@/lib/timezones";
import { accountError } from "@/lib/account-errors";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-accent";

function Shell({
  children,
  onClose,
  canDismiss = true,
  maxWidth = "max-w-md",
}: {
  children: React.ReactNode;
  onClose: () => void;
  canDismiss?: boolean;
  maxWidth?: string;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4">
      <button
        type="button"
        aria-label="close"
        onClick={canDismiss ? onClose : undefined}
        className={`absolute inset-0 bg-background/80 backdrop-blur-sm ${
          canDismiss ? "cursor-pointer" : "cursor-default"
        }`}
      />
      <div
        className={`relative w-full ${maxWidth} rounded-3xl bg-surface p-6 sm:p-7 ring-1 ring-border shadow-2xl transition-all duration-150`}
      >
        {children}
      </div>
    </div>
  );
}

/** Окно входа / регистрации и первичного заполнения профиля */
export function AuthDialog({
  onClose,
  initialMode,
}: {
  onClose: () => void;
  initialMode?: "in" | "up";
}) {
  const { t, settings } = useSettings();
  const { account, signUp, signIn, resendVerification, markOnboarded } = useAccount();

  const { profile, update, loaded } = useProfile();
  const navigate = useNavigate();
  const router = useRouter();

  const copy = resetCopy(settings.language);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState("");
  const [canResend, setCanResend] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [step, setStep] = useState<"auth" | "onboarding">(
    account && !account.onboarded ? "onboarding" : "auth",
  );
  const [mode, setMode] = useState<"in" | "up">(
    initialMode ?? (account ? "in" : "up"),
  );
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState(account?.email ?? "");
  const [password, setPassword] = useState("");
  const [policy, setPolicy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Automatically switch to onboarding step if an account is present but not onboarded yet
  useEffect(() => {
    if (account && !account.onboarded) {
      setStep("onboarding");
    }
  }, [account?.id, account?.onboarded]);

  const splitFullName = (name?: string) => {
    const parts = (name || "").trim().split(/\s+/);
    return {
      firstName: parts[0] || "",
      lastName: parts.slice(1).join(" ") || "",
    };
  };

  const [form, setForm] = useState(() => {
    const { firstName, lastName } = splitFullName(profile.fullName);
    return {
      firstName,
      lastName,
      subject: profile.subject || "",
      age: profile.age ? String(profile.age) : "",
      city: profile.city || "",
      phone: profile.phone || "",
      bio: profile.bio || "",
    };
  });

  useEffect(() => {
    if (step !== "onboarding" || !loaded) return;
    const { firstName, lastName } = splitFullName(profile.fullName);
    setForm((prev) => ({
      firstName: prev.firstName || firstName,
      lastName: prev.lastName || lastName,
      subject: prev.subject || profile.subject,
      age: prev.age || (profile.age ? String(profile.age) : ""),
      city: prev.city || profile.city,
      phone: prev.phone || profile.phone,
      bio: prev.bio || profile.bio,
    }));
  }, [step, loaded, profile]);

  const finish = async () => {
    await router.preloadRoute({ to: "/dashboard" });
    await navigate({ to: "/dashboard" });
    onClose();
  };

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      return setError(settings.language === "uk" ? "Введіть email" : "Введите email");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return setError(
        settings.language === "uk"
          ? "Некоректний формат email (приклад: name@example.com)"
          : "Некорректный формат email (пример: name@example.com)",
      );
    }
    if (!password) {
      return setError(settings.language === "uk" ? "Введіть пароль" : "Введите пароль");
    }
    if (mode === "up" && password.length < 6) {
      return setError(
        settings.language === "uk"
          ? `Пароль має містити щонайменше 6 символів (зараз ${password.length})`
          : `Пароль должен содержать минимум 6 символов (сейчас ${password.length})`,
      );
    }
    if (mode === "up" && !policy) {
      return setError(t("auth_policy_required"));
    }

    setBusy(true);
    try {
      if (mode === "up") {
        const signedIn = await signUp(trimmedEmail, password);
        setError(null);
        if (!signedIn) {
          setMessage(copy.verify);
          setCanResend(true);
          return;
        }
        setStep("onboarding");
      } else {
        const onboarded = await signIn(trimmedEmail, password);
        setError(null);
        if (onboarded) {
          await finish();
        } else {
          setStep("onboarding");
        }
      }
    } catch (err: unknown) {
      const errText = accountError(err, settings.language);
      setError(errText);
      const isUnconfirmed =
        (err && typeof err === "object" && "code" in err && (err as { code: string }).code === "email_not_confirmed") ||
        (errText && errText === copy.verify);
      if (isUnconfirmed) {
        setCanResend(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) return;
    setResending(true);
    setError(null);
    try {
      await resendVerification(trimmedEmail);
      setMessage(
        settings.language === "uk"
          ? "Нове посилання для підтвердження надіслано на вашу пошту!"
          : "Новая ссылка для подтверждения отправлена на вашу почту!",
      );
    } catch (err: unknown) {
      setError(accountError(err, settings.language));
    } finally {
      setResending(false);
    }
  };

  const submitOnboarding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firstName.trim() || !form.age.trim() || !form.phone.trim()) {
      return setError(
        settings.language === "uk"
          ? "Заповніть обов'язкові поля: Ім'я, Вік та Телефон"
          : "Заполните обязательные поля: Имя, Возраст и Телефон",
      );
    }
    setBusy(true);
    try {
      const combinedFullName = [form.firstName.trim(), form.lastName.trim()].filter(Boolean).join(" ");
      try {
        await update({
          fullName: combinedFullName,
          subject: form.subject.trim(),
          age: Number(form.age) || 0,
          city: form.city.trim(),
          phone: form.phone.trim(),
          bio: form.bio.trim(),
          email: email || profile.email,
          teachingSince: profile.teachingSince || new Date().toISOString().slice(0, 10),
        });
      } catch (profileErr) {
        console.warn("Could not sync profile to cloud immediately, saved locally:", profileErr);
      }
      void timeZoneForCity(form.city);
      await markOnboarded();
      setError(null);
      await finish();
    } catch (err) {
      setError(accountError(err, settings.language));
    } finally {
      setBusy(false);
    }
  };

  if (forgot) {
    return (
      <Shell onClose={onClose} canDismiss={true}>
        <ForgotPassword email={email} onBack={() => setForgot(false)} />
      </Shell>
    );
  }

  const isUk = settings.language === "uk";
  const firstNameLabel = isUk ? "Ім'я" : settings.language === "en" ? "First name" : "Имя";
  const lastNameLabel = isUk ? "Прізвище" : settings.language === "en" ? "Last name" : "Фамилия";

  if (step === "onboarding") {
    return (
      <Shell onClose={onClose} canDismiss={false} maxWidth="max-w-xl sm:max-w-2xl">
        <h2 className="font-display text-2xl font-extrabold">{t("onb_title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("onb_sub")}</p>
        <form onSubmit={submitOnboarding} className="mt-5 grid gap-3 sm:grid-cols-2">
          {/* Колонка 1 слева: Имя, справа: Фамилия */}
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {firstNameLabel} <span className="text-accent">· {t("p_required")}</span>
            </span>
            <input
              className={inputClass}
              value={form.firstName}
              placeholder={firstNameLabel}
              onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {lastNameLabel}
            </span>
            <input
              className={inputClass}
              value={form.lastName}
              placeholder={lastNameLabel}
              onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
            />
          </label>

          {/* Колонка 2: Предмет слева, Возраст справа */}
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t("p_subject")}
            </span>
            <input
              className={inputClass}
              value={form.subject}
              placeholder={t("p_subject_hint") || t("p_subject")}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t("p_age")} <span className="text-accent">· {t("p_required")}</span>
            </span>
            <input
              className={inputClass}
              inputMode="numeric"
              value={form.age}
              placeholder="30"
              onChange={(e) => setForm((f) => ({ ...f, age: e.target.value }))}
            />
          </label>

          {/* Колонка 3: Телефон слева, Город справа */}
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t("p_phone")} <span className="text-accent">· {t("p_required")}</span>
            </span>
            <input
              className={inputClass}
              value={form.phone}
              placeholder="+380..."
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t("p_city")}
            </span>
            <input
              className={inputClass}
              value={form.city}
              placeholder={t("p_city")}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            />
          </label>

          {/* Колонка 4: О себе на всю ширину */}
          <label className="block sm:col-span-2">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t("p_bio")}
            </span>
            <textarea
              rows={2}
              className={inputClass}
              value={form.bio}
              placeholder={t("p_bio")}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
            />
          </label>

          {error ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive sm:col-span-2">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span className="leading-relaxed">{error}</span>
            </div>
          ) : null}

          <Button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-accent px-4 py-3 text-sm font-bold text-accent-foreground sm:col-span-2"
          >
            {busy ? (isUk ? "Збереження..." : "Сохранение...") : t("onb_save")}
          </Button>
        </form>
      </Shell>
    );
  }

  return (
    <Shell onClose={onClose} canDismiss={true}>
      <h2 className="font-display text-2xl font-extrabold">
        {mode === "in" ? t("auth_signin_title") : t("auth_signup_title")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{t("auth_sub")}</p>

      <form onSubmit={submitAuth} className="mt-6 space-y-3">
        <div>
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
        </div>

        <div>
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
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={showPassword ? copy.hidePassword : copy.showPassword}
              title={showPassword ? copy.hidePassword : copy.showPassword}
              aria-pressed={showPassword}
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-1 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </Button>
          </div>
          {mode === "up" ? (
            <p className="mt-1.5 px-1 text-[11px] text-muted-foreground">
              {password.length === 0
                ? (settings.language === "uk"
                    ? "Пароль: щонайменше 6 символів"
                    : "Пароль: не менее 6 символов")
                : password.length < 6
                  ? (settings.language === "uk"
                      ? `Щонайменше 6 символів (ще ${6 - password.length})`
                      : `Не менее 6 символов (ещё ${6 - password.length})`)
                  : (settings.language === "uk"
                      ? "✓ Надійна довжина пароля"
                      : "✓ Подходящая длина пароля")}
            </p>
          ) : null}
        </div>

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

        {error ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span className="leading-relaxed">{error}</span>
          </div>
        ) : null}

        {message && (
          <div className="space-y-2">
            <p role="status" className="rounded-xl border border-accent/30 bg-accent/10 p-3 text-xs text-accent">
              {message}
            </p>
            {canResend && (
              <button
                type="button"
                disabled={resending}
                onClick={handleResend}
                className="w-full text-center text-xs font-semibold text-accent hover:underline disabled:opacity-50"
              >
                {resending
                  ? (settings.language === "uk" ? "Надсилаємо..." : "Отправляем...")
                  : (settings.language === "uk" ? "Надіслати посилання повторно" : "Отправить ссылку повторно")}
              </button>
            )}
          </div>
        )}

        {canResend && !message && (
          <button
            type="button"
            disabled={resending}
            onClick={handleResend}
            className="w-full text-center text-xs font-semibold text-accent hover:underline disabled:opacity-50"
          >
            {resending
              ? (settings.language === "uk" ? "Надсилаємо..." : "Отправляем...")
              : (settings.language === "uk" ? "Отправить ссылку повторно" : "Отправить ссылку повторно")}
          </button>
        )}

        <Button
          disabled={busy}
          type="submit"
          className="w-full rounded-xl bg-accent px-4 py-3 text-sm font-bold text-accent-foreground"
        >
          {busy
            ? (settings.language === "uk" ? "Зачекайте..." : "Подождите...")
            : mode === "in"
              ? t("auth_signin")
              : t("auth_signup")}
        </Button>
      </form>

      {mode === "in" && (
        <Button
          variant="link"
          className="mt-2 w-full text-muted-foreground hover:text-foreground"
          onClick={() => setForgot(true)}
        >
          {copy.forgot}
        </Button>
      )}

      <Button
        variant="link"
        onClick={() => {
          setMode(mode === "in" ? "up" : "in");
          setShowPassword(false);
          setError(null);
          setMessage("");
        }}
        className="mt-4 w-full text-center text-xs text-muted-foreground hover:text-foreground"
      >
        {mode === "in" ? t("auth_no") : t("auth_have")}
      </Button>
    </Shell>
  );
}
