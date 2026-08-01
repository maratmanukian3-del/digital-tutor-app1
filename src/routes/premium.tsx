import { createFileRoute } from "@tanstack/react-router";
import { Check, Sparkles } from "lucide-react";
import { useState } from "react";

import { AppNav } from "@/components/AppNav";
import { useSettings } from "@/lib/app-settings";
import { useSubscription, type PlanId } from "@/lib/subscription";

export const Route = createFileRoute("/premium")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Тарифы TutorFlow — Free, Premium и Premium Pro" },
      {
        name: "description",
        content:
          "Три тарифа TutorFlow: бесплатный до 3 учеников, Premium 200 ₴/мес до 7 учеников и Premium Pro 350 ₴/мес без лимитов.",
      },
      { property: "og:title", content: "Тарифы TutorFlow" },
      {
        property: "og:description",
        content: "Free, Premium 200 ₴/мес и Premium Pro 350 ₴/мес для репетиторов.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PremiumPage,
});

type Plan = {
  id: PlanId;
  name: string;
  tagline: string;
  month: number;
  year: number;
  perks: string[];
  highlight?: boolean;
  cta: string;
};

const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Для знакомства с приложением",
    month: 0,
    year: 0,
    perks: ["До 3 учеников", "Базовое ведение учеников", "Основные функции приложения"],
    cta: "Текущий план",
  },
  {
    id: "premium",
    name: "Premium",
    tagline: "Для репетиторов с небольшой базой учеников",
    month: 200,
    year: 2400,
    perks: [
      "До 7 учеников",
      "Напоминания об уроках",
      "Экспорт данных (до 3 учеников в месяц)",
      "Резервные копии данных",
    ],
    highlight: true,
    cta: "Оформить Premium",
  },
  {
    id: "pro",
    name: "Premium Pro",
    tagline: "Для профессиональных репетиторов",
    month: 350,
    year: 4200,
    perks: [
      "Неограниченное количество учеников",
      "История оплат (кто оплатил / кто должен)",
      "Автоматические напоминания об оплате ученикам",
      "Приоритетная поддержка",
      "Экспорт данных без ограничений (Excel/PDF)",
      "Аналитика доходов и посещаемости",
    ],
    cta: "Оформить Premium Pro",
  },
];

function PremiumPage() {
  const { t } = useSettings();
  const { sub, subscribe, cancel } = useSubscription();
  const [period, setPeriod] = useState<"month" | "year">("month");
  const activePlan = plans.find((p) => p.id === sub.plan);
  const until = sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString("uk-UA") : null;

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <AppNav />

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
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

        <div className="animate-rise mx-auto mt-6 flex w-fit max-w-full flex-wrap items-center justify-center gap-3 rounded-2xl bg-surface px-5 py-3 text-sm ring-1 ring-border">
          <span className="text-muted-foreground">{t("sub_current")}:</span>
          <span className="font-display font-bold text-accent">{activePlan?.name ?? "Free"}</span>
          {until ? (
            <span className="text-xs text-muted-foreground">
              {t("sub_active_until")} {until} · {sub.period === "year" ? t("premium_year") : t("premium_month")}
            </span>
          ) : null}
          {sub.plan !== "free" ? (
            <button
              onClick={cancel}
              className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              {t("sub_cancel")}
            </button>
          ) : null}
        </div>

        <div
          className="animate-rise mx-auto mt-8 flex w-fit rounded-full bg-surface p-1 ring-1 ring-border"
          style={{ animationDelay: "0.1s" }}
        >
          {(["month", "year"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                period === p
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p === "month" ? t("premium_month") : t("premium_year")}
            </button>
          ))}
        </div>

        <section className="mt-10 grid items-start gap-5 lg:grid-cols-3">
          {plans.map((plan, i) => {
            const amount = period === "month" ? plan.month : plan.year;
            return (
              <div
                key={plan.id}
                className={`animate-rise flex h-full flex-col rounded-3xl p-7 ring-1 sm:p-8 ${
                  plan.highlight
                    ? "bg-surface ring-2 ring-accent"
                    : "bg-surface ring-border"
                }`}
                style={{ animationDelay: `${0.15 * (i + 1)}s` }}
              >
                {plan.highlight ? (
                  <span className="mb-3 w-fit rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-accent-foreground">
                    Популярный
                  </span>
                ) : null}
                <h2 className="font-display text-2xl font-extrabold">{plan.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>

                <div className="mt-6">
                  <span className="font-display text-4xl font-extrabold">
                    {amount.toLocaleString("uk-UA")} ₴
                  </span>
                  <span className="ml-2 text-sm text-muted-foreground">
                    {period === "month" ? "/мес" : "/год"}
                  </span>
                </div>
                {plan.month > 0 ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {period === "month"
                      ? `или ${plan.year.toLocaleString("uk-UA")} ₴ в год`
                      : `или ${plan.month.toLocaleString("uk-UA")} ₴ в месяц`}
                  </p>
                ) : null}

                <ul className="mt-6 grid flex-1 gap-3">
                  {plan.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-3 text-sm">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-accent/15">
                        <Check className="size-3 text-accent" />
                      </span>
                      {perk}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => subscribe(plan.id, period)}
                  disabled={sub.plan === plan.id && (plan.id === "free" || sub.period === period)}
                  className={`mt-8 w-full rounded-full px-6 py-3 text-sm font-semibold transition-opacity ${
                    sub.plan === plan.id
                      ? "cursor-default border border-accent/50 bg-accent/10 text-accent"
                      : plan.id === "free"
                        ? "border border-border text-muted-foreground hover:bg-accent/10"
                        : "bg-accent text-accent-foreground hover:opacity-90"
                  }`}
                >
                  {sub.plan === plan.id ? `✓ ${t("sub_activated")}` : plan.cta}
                </button>
              </div>
            );
          })}
        </section>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          {t("sub_demo")} · {t("premium_faq")}
        </p>
      </main>
    </div>
  );
}
