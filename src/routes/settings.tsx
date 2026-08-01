import { createFileRoute } from "@tanstack/react-router";
import { Bell, Globe, Moon, RotateCcw, Sun } from "lucide-react";

import { AppNav } from "@/components/AppNav";
import { useSettings, type Language, type Settings } from "@/lib/app-settings";

export const Route = createFileRoute("/settings")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Настройки — TutorFlow" },
      {
        name: "description",
        content: "Смена языка, светлой и тёмной темы, валюты и уведомлений в TutorFlow.",
      },
      { property: "og:title", content: "Настройки — TutorFlow" },
      { property: "og:description", content: "Язык, тема, валюта и уведомления." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SettingsPage,
});

const languages: { id: Language; label: string }[] = [
  { id: "ru", label: "Русский" },
  { id: "uk", label: "Українська" },
  { id: "en", label: "English" },
];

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
    <div className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <div className="text-sm font-semibold">{title}</div>
        {hint ? <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div> : null}
      </div>
      <div className="shrink-0">{children}</div>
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
    <div className="flex rounded-full bg-background/60 p-1 ring-1 ring-border">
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

function SettingsPage() {
  const { settings, update, reset, t } = useSettings();

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <AppNav />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t("settings_title")}
        </h1>
        <p className="animate-rise mt-2 text-sm text-muted-foreground">{t("settings_sub")}</p>

        <section
          className="animate-rise mt-8 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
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
          </div>
        </section>

        <section
          className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.2s" }}
        >
          <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
            <Globe className="size-4 text-accent" />
            {t("settings_language")}
          </h2>
          <div className="flex flex-wrap gap-2">
            {languages.map((l) => (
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

        <section
          className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.3s" }}
        >
          <h2 className="mb-4 font-display text-lg font-bold">{t("settings_general")}</h2>
          <div className="divide-y divide-border/60">
            <Row title={t("settings_currency")}>
              <Segmented
                value={settings.currency}
                onChange={(v) => update({ currency: v as Settings["currency"] })}
                options={[
                  { id: "UAH", label: "₴ UAH" },
                  { id: "USD", label: "$ USD" },
                  { id: "EUR", label: "€ EUR" },
                ]}
              />
            </Row>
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
            <Row title={t("settings_notifications")} hint={t("settings_notifications_hint")}>
              <span className="flex items-center gap-3">
                <Bell className="size-4 text-muted-foreground" />
                <Toggle
                  on={settings.notifications}
                  onChange={(v) => update({ notifications: v })}
                />
              </span>
            </Row>
          </div>
        </section>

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
    </div>
  );
}
