import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  BellRing,
  ChevronDown,
  Coins,
  Globe,
  Lock,
  Moon,
  Palette as PaletteIcon,
  RotateCcw,
  Sun,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { LANGUAGES, PALETTES, useSettings, type Language, type Settings } from "@/lib/app-settings";
import { CURRENCIES, currencyName, currencySymbol } from "@/lib/currencies";
import { FAQ } from "@/lib/faq";
import { notify, requestNotificationPermission } from "@/lib/notifications";
import { resetAccountCopy } from "@/lib/reset-account-copy";
import { ROUTE_SEO } from "@/lib/seo";
import { useSubscription } from "@/lib/subscription";
import { useAccount } from "@/lib/account";
import { useTutorData } from "@/lib/tutor-data";
import { AppAndSyncSection } from "@/components/InstallAppTrigger";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/settings")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Настройки — Digital Tutor" },
      {
        name: "description",
        content: "Смена языка, светлой и тёмной темы, валюты и уведомлений в Digital Tutor.",
      },
      { property: "og:title", content: "Настройки — Digital Tutor" },
      { property: "og:description", content: "Язык, тема, валюта и уведомления." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

function Row({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start gap-2.5 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <div className="text-sm font-semibold">{title}</div>
        {hint ? <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div> : null}
      </div>
      <div className="max-w-full shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
        on ? "bg-accent" : "bg-border"
      }`}
    >
      <span
        className={`size-5 rounded-full bg-background transition-transform ${
          on ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string; icon?: React.ReactNode }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex max-w-full flex-wrap rounded-2xl bg-background/60 p-1 ring-1 ring-border sm:rounded-full">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
            value === o.id
              ? "bg-accent text-accent-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}

function NotificationsSection() {
  const { settings, update, t } = useSettings();
  const { isPro } = useSubscription();
  const [perm, setPerm] = useState<string>("default");

  useEffect(() => {
    if (typeof Notification !== "undefined") setPerm(Notification.permission);
  }, []);

  return (
    <section
      className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8"
      style={{ animationDelay: "0.25s" }}
    >
      <h2 className="mb-1 flex items-center gap-2 font-display text-lg font-bold">
        <BellRing className="size-4 text-accent" />
        {t("notif_section")}
      </h2>
      {!isPro ? (
        <p className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" /> {t("notif_pro")}
        </p>
      ) : null}

      <div className={`divide-y divide-border/60 ${isPro ? "" : "pointer-events-none opacity-50"}`}>
        <Row title={t("notif_lesson_time")} hint={t("notif_lesson_time_hint")}>
          <Segmented
            value={String(settings.lessonReminderMin)}
            onChange={(v) => update({ lessonReminderMin: Number(v) })}
            options={[
              { id: "0", label: t("notif_off") },
              { id: "10", label: "10" },
              { id: "30", label: "30" },
              { id: "60", label: "60" },
            ]}
          />
        </Row>
        <Row title={t("notif_payment")} hint={t("notif_payment_hint")}>
          <Toggle
            on={settings.paymentReminders}
            onChange={(v) => update({ paymentReminders: v })}
          />
        </Row>
        <Row title={t("notif_payment_day")}>
          <select
            value={settings.paymentDay}
            onChange={(e) => update({ paymentDay: Number(e.target.value) })}
            className="rounded-full border border-border bg-background px-4 py-1.5 text-xs font-semibold"
          >
            {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </Row>
        <Row title={perm === "granted" ? t("notif_permission_on") : t("notif_permission")}>
          <span className="flex flex-wrap gap-2">
            {perm !== "granted" ? (
              <button
                onClick={async () => setPerm(await requestNotificationPermission())}
                className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-accent-foreground"
              >
                {t("notif_permission")}
              </button>
            ) : null}
            <button
              onClick={() => notify(t("notif_lesson_title"), t("notif_test"))}
              className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              {t("notif_test")}
            </button>
          </span>
        </Row>
      </div>
    </section>
  );
}

function SettingsPage() {
  const { settings, update, reset, t } = useSettings();
  const { account, signOut, deleteAccount } = useAccount();
  const { clearAllStudents } = useTutorData();
  const navigate = useNavigate();
  const accountCopy = resetAccountCopy(settings.language);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <SEO
        title={ROUTE_SEO.settings[settings.language].title}
        description={ROUTE_SEO.settings[settings.language].description}
        path="/settings"
        noIndex
      />
      <main className="mx-auto max-w-3xl px-3.5 py-6 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
          {t("settings_title")}
        </h1>
        <p className="animate-rise mt-1.5 text-sm text-muted-foreground sm:mt-2">
          {t("settings_sub")}
        </p>

        <section
          className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-8 sm:p-8"
          style={{ animationDelay: "0.1s" }}
        >
          <h2 className="mb-4 font-display text-lg font-bold">{t("settings_appearance")}</h2>
          <div className="divide-y divide-border/60">
            <Row title={t("settings_theme")}>
              <Segmented
                value={settings.theme}
                onChange={(v) => update({ theme: v })}
                options={[
                  { id: "dark", label: t("theme_dark"), icon: <Moon className="size-3.5" /> },
                  { id: "light", label: t("theme_light"), icon: <Sun className="size-3.5" /> },
                ]}
              />
            </Row>
            <Row title={t("settings_compact")} hint={t("settings_compact_hint")}>
              <Toggle on={settings.compact} onChange={(v) => update({ compact: v })} />
            </Row>
            <div className="py-4 last:pb-0">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <PaletteIcon className="size-4 text-accent" />
                {t("settings_palette")}
              </div>
              <div className="mb-3 text-xs text-muted-foreground">{t("settings_palette_hint")}</div>
              <div className="flex flex-wrap gap-2">
                {PALETTES.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => update({ palette: p.id })}
                    className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-semibold transition-colors ${
                      settings.palette === p.id
                        ? "border-accent text-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="flex">
                      <span
                        className="size-4 rounded-full ring-1 ring-border"
                        style={{ background: p.colors[0] }}
                      />
                      <span
                        className="-ml-1.5 size-4 rounded-full ring-1 ring-border"
                        style={{ background: p.colors[1] }}
                      />
                    </span>
                    {t(p.key)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8"
          style={{ animationDelay: "0.2s" }}
        >
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
            <Globe className="size-4 text-accent" />
            {t("settings_language")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l.id}
                onClick={() => update({ language: l.id })}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                  settings.language === l.id
                    ? "bg-accent text-accent-foreground"
                    : "border border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </section>

        <AppAndSyncSection />

        <section
          className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8"
          style={{ animationDelay: "0.3s" }}
        >
          <h2 className="mb-4 font-display text-lg font-bold">{t("settings_general")}</h2>
          <div className="divide-y divide-border/60">
            <div className="py-4 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Coins className="size-4 text-accent" />
                  <span>{t("settings_currency")}</span>
                </div>
                <span className="rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-0.5 font-mono text-xs font-bold text-accent">
                  {currencySymbol(settings.currency)} {settings.currency}
                </span>
              </div>
              <p className="mt-1 mb-3 text-xs text-muted-foreground">
                {t("settings_currency_hint")}
              </p>
              <div
                data-testid="currency-grid"
                className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
              >
                {CURRENCIES.map((c) => {
                  const active = settings.currency === c.code;
                  const label = currencyName(c.code, settings.language);
                  return (
                    <button
                      key={c.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => update({ currency: c.code })}
                      className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                        active
                          ? "border-accent bg-accent/15 text-foreground"
                          : "border-border bg-background/40 text-muted-foreground hover:border-accent/50 hover:text-foreground"
                      }`}
                    >
                      <span
                        className={`inline-flex min-w-8 shrink-0 items-center justify-center rounded-lg px-1.5 py-1 font-mono text-xs font-bold ${
                          active
                            ? "bg-accent text-accent-foreground"
                            : "bg-surface text-foreground ring-1 ring-border/70"
                        }`}
                      >
                        {c.symbol}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold leading-tight text-foreground">
                          {c.code}
                        </span>
                        <span className="block truncate text-[11px] leading-tight text-muted-foreground">
                          {label}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <Row title={t("settings_week")}>
              <Segmented
                value={settings.weekStart}
                onChange={(v) => update({ weekStart: v as Settings["weekStart"] })}
                options={[
                  { id: "mon", label: t("week_mon") },
                  { id: "sun", label: t("week_sun") },
                ]}
              />
            </Row>
            <Row title={t("settings_clock")} hint={t("settings_clock_hint")}>
              <Toggle on={settings.showClock} onChange={(v) => update({ showClock: v })} />
            </Row>
            <Row title={t("settings_askpw")} hint={t("settings_askpw_hint")}>
              <Toggle on={settings.askPassword} onChange={(v) => update({ askPassword: v })} />
            </Row>
            {account ? (
              <>
                <Row
                  title={t("settings_signout")}
                  hint={`${t("settings_signedin")} ${account.email}`}
                >
                  <button
                    onClick={signOut}
                    className="rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {t("settings_signout")}
                  </button>
                </Row>
                <Row title={accountCopy.clearTitle} hint={accountCopy.clearHint}>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 px-4 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10"
                  >
                    <Trash2 className="size-3.5" />
                    {accountCopy.clearBtn}
                  </button>
                </Row>
                <Row title={t("settings_delete_title")} hint={t("settings_delete_hint")}>
                  <button
                    type="button"
                    data-testid="delete-account-btn"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-destructive/50 bg-destructive/10 px-4 py-2 text-xs font-semibold text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 className="size-3.5" />
                    {t("settings_delete_btn")}
                  </button>
                </Row>
              </>
            ) : null}

            <Row title={t("settings_nav")} hint={t("settings_nav_hint")}>
              <Segmented
                value={settings.navStyle}
                onChange={(v) => update({ navStyle: v as Settings["navStyle"] })}
                options={[
                  { id: "bottom", label: t("navstyle_bottom") },
                  { id: "sidebar", label: t("navstyle_sidebar") },
                  { id: "top", label: t("navstyle_top") },
                ]}
              />
            </Row>
          </div>
        </section>

        <section
          className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8"
          style={{ animationDelay: "0.35s" }}
        >
          <SettingsFaqSection
            language={settings.language}
            title={t("faq_title")}
            intro={t("faq_intro")}
          />

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 p-4">
            <div>
              <div className="text-sm font-semibold">{t("support_title")}</div>
              <div className="text-xs text-muted-foreground">{t("support_hint")}</div>
            </div>
            <Button
              asChild
              size="sm"
              className="rounded-full bg-accent text-xs text-accent-foreground hover:bg-accent/90"
            >
              <a
                href="https://t.me/Digital_tutorl_support_bot"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("support_btn")}
              </a>
            </Button>
          </div>
        </section>

        <NotificationsSection />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">{t("settings_saved")}</p>
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            {t("settings_reset")}
          </button>
        </div>
      </main>

      <Dialog open={confirmClear} onOpenChange={setConfirmClear}>
        <DialogContent
          data-testid="confirm-clear-dialog"
          className="w-[calc(100vw-2rem)] max-w-md rounded-3xl border border-destructive/30 bg-surface p-6 text-foreground shadow-2xl sm:p-7"
        >
          <DialogHeader className="items-center text-center sm:text-center">
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-destructive/15 text-destructive ring-1 ring-destructive/30">
              <AlertTriangle className="size-6" />
            </div>
            <DialogTitle className="font-display text-xl font-extrabold">
              {accountCopy.clearConfirm}
            </DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
              {accountCopy.clearHint}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmClear(false)}
              className="flex-1 rounded-full"
            >
              {accountCopy.clearCancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                clearAllStudents();
                setConfirmClear(false);
                toast.success(accountCopy.clearDone);
              }}
              className="flex-1 rounded-full font-bold"
            >
              <Trash2 className="mr-1.5 size-4" />
              {accountCopy.clearBtn}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={confirmDelete}
        onOpenChange={(open) => {
          if (!deletingAccount) setConfirmDelete(open);
        }}
      >
        <DialogContent
          data-testid="confirm-delete-account-dialog"
          className="w-[calc(100vw-2rem)] max-w-md rounded-3xl border border-destructive/40 bg-surface p-6 text-foreground shadow-2xl sm:p-7"
        >
          <DialogHeader className="items-center text-center sm:text-center">
            <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-destructive/15 text-destructive ring-1 ring-destructive/30">
              <AlertTriangle className="size-6" />
            </div>
            <DialogTitle className="font-display text-xl font-extrabold">
              {t("settings_delete_confirm")}
            </DialogTitle>
            <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
              {t("settings_delete_warn")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 flex-col gap-2 sm:flex-row sm:justify-center">
            <Button
              type="button"
              variant="outline"
              disabled={deletingAccount}
              onClick={() => setConfirmDelete(false)}
              className="flex-1 rounded-full"
            >
              {accountCopy.clearCancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deletingAccount}
              data-testid="confirm-delete-account-btn"
              onClick={async () => {
                setDeletingAccount(true);
                try {
                  await deleteAccount();
                  setConfirmDelete(false);
                  toast.success(t("settings_delete_done"));
                  void navigate({ to: "/", replace: true });
                } catch {
                  toast.error(t("settings_delete_err"));
                } finally {
                  setDeletingAccount(false);
                }
              }}
              className="flex-1 rounded-full font-bold"
            >
              <Trash2 className="mr-1.5 size-4" />
              {deletingAccount ? t("settings_delete_busy") : t("settings_delete_btn")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SettingsFaqSection({
  language,
  title,
  intro,
}: {
  language: Language;
  title: string;
  intro: string;
}) {
  const groups = FAQ[language] ?? FAQ.en;

  return (
    <>
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <p className="mb-4 mt-1 text-xs text-muted-foreground">{intro}</p>
      <div className="space-y-2">
        {groups.map((group) => (
          <details
            key={group.title}
            className="rounded-xl border border-border/60 bg-background/40 px-4"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3.5 text-sm font-bold marker:hidden">
              <span>{group.title}</span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform [details[open]_&]:rotate-180" />
            </summary>
            <div className="divide-y divide-border/60 border-t border-border/60 py-1">
              {group.items.map((item) => (
                <details key={item.q} className="py-3">
                  <summary className="cursor-pointer list-none text-sm font-semibold marker:hidden">
                    <span className="text-accent">— </span>
                    {item.q}
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </details>
              ))}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
