import { createFileRoute } from "@tanstack/react-router";
import { Check, Sparkles } from "lucide-react";
import { useState } from "react";

import { AppNav } from "@/components/AppNav";
import { useSettings } from "@/lib/app-settings";

export const Route = createFileRoute("/premium")({
  head: () => ({
    meta: [
      { title: "Премиум-подписка TutorFlow — 149 ₴ в месяц" },
      {
        name: "description",
        content:
          "Премиум TutorFlow: неограниченное число учеников, аналитика дохода, напоминания и экспорт данных.",
      },
      { property: "og:title", content: "Премиум-подписка TutorFlow" },
      {
        property: "og:description",
        content: "Без лимитов на учеников, аналитика дохода и напоминания — 149 ₴ в месяц.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PremiumPage,
});

const perks = [
  "Неограниченное число учеников",
  "Аналитика дохода по месяцам",
  "Автонапоминания ученикам об уроке",
  "Экспорт данных в Excel и PDF",
  "История домашних заданий без ограничений",
  "Приоритетная поддержка",
];

function PremiumPage() {
  const { t } = useSettings();
  const [plan, setPlan] = useState<"month" | "year">("month");

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppNav />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="animate-rise text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            <Sparkles className="size-3.5" /> Premium
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            {t("premium_title")}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            {t("premium_sub")}
          </p>
        </div>

        <div
          className="animate-rise mx-auto mt-8 flex w-fit rounded-full bg-surface p-1 ring-1 ring-border"
          style={{ animationDelay: "0.1s" }}
        >
          {(["month", "year"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPlan(p)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                plan === p
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p === "month" ? t("premium_month") : t("premium_year")}
            </button>
          ))}
        </div>

        <section
          className="animate-rise mt-8 rounded-3xl bg-surface p-8 ring-1 ring-border sm:p-10"
          style={{ animationDelay: "0.2s" }}
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="font-display text-5xl font-extrabold">
                {plan === "month" ? "149 ₴" : "1 490 ₴"}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {plan === "month" ? t("premium_month") : `${t("premium_year")} · ${t("premium_save")}`}
              </p>
            </div>
            <button className="rounded-full bg-accent px-7 py-3 font-semibold text-accent-foreground transition-opacity hover:opacity-90">
              {t("premium_buy")}
            </button>
          </div>

          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {perks.map((perk) => (
              <li key={perk} className="flex items-start gap-3 text-sm">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15">
                  <Check className="size-3 text-accent" />
                </span>
                {perk}
              </li>
            ))}
          </ul>

          <p className="mt-8 text-xs text-muted-foreground">{t("premium_faq")}</p>
        </section>
      </main>
    </div>
  );
}
