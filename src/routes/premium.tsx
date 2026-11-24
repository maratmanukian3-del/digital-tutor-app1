import { createFileRoute } from "@tanstack/react-router";
import { Check, Sparkles } from "lucide-react";
import { useState } from "react";

import { useSettings } from "@/lib/app-settings";
import { useSubscription } from "@/lib/subscription";
import { planContent } from "@/lib/plan-content";
import { Button } from "@/components/ui/button";
import { LOCALES } from "@/lib/app-settings";

export const Route = createFileRoute("/premium")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Тарифы Digital Tutor — Free, Premium и Premium Pro" },
      {
        name: "description",
        content:
          "Три тарифа Digital Tutor: бесплатный до 3 учеников, Premium 200 ₴/мес до 7 учеников и Premium Pro 350 ₴/мес без лимитов.",
      },
      { property: "og:title", content: "Тарифы Digital Tutor" },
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

function PremiumPage() {
  const { settings } = useSettings();
  const { copy: c, plans, comparison } = planContent(settings.language);
  const locale = LOCALES[settings.language];
  const { sub, subscribe, cancel } = useSubscription();
  const [period, setPeriod] = useState<"month" | "year">("month");
  const activePlan = plans.find((p) => p.id === sub.plan);
  const until = sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString(locale) : null;

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="animate-rise text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
            <Sparkles className="size-3.5" /> Premium
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            {c.title}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            {c.subtitle}
          </p>
        </div>

        <div className="animate-rise mx-auto mt-6 flex w-fit max-w-full flex-wrap items-center justify-center gap-3 rounded-2xl bg-surface px-5 py-3 text-sm ring-1 ring-border">
          <span className="text-muted-foreground">{c.current}:</span>
          <span className="font-display font-bold text-accent">{activePlan?.name ?? "Free"}</span>
          {until ? (
            <span className="text-xs text-muted-foreground">
              {c.until} {until} · {sub.period === "year" ? c.year : c.month}
            </span>
          ) : null}
          {sub.plan !== "free" ? (
            <Button variant="ghost"
              onClick={cancel}
              className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              {c.cancel}
            </Button>
          ) : null}
        </div>

        <div
          className="animate-rise mx-auto mt-8 flex w-fit rounded-full bg-surface p-1 ring-1 ring-border"
          style={{ animationDelay: "0.1s" }}
        >
          {(["month", "year"] as const).map((p) => (
            <Button variant="ghost"
              key={p}
              onClick={() => setPeriod(p)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                period === p
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {p === "month" ? c.month : c.year}
            </Button>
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
                    {c.popular}
                  </span>
                ) : null}
                <h2 className="font-display text-2xl font-extrabold">{plan.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>

                <div className="mt-6">
                  <span className="font-display text-4xl font-extrabold">
                    {amount.toLocaleString(locale)} ₴
                  </span>
                  <span className="ml-2 text-sm text-muted-foreground">
                    {period === "month" ? c.perMonth : c.perYear}
                  </span>
                </div>
                {plan.month > 0 ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {period === "month"
                      ? `${plan.year.toLocaleString(locale)} ₴ ${c.perYear}`
                      : `${plan.month.toLocaleString(locale)} ₴ ${c.perMonth}`}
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

                <Button variant="ghost"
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
                  {sub.plan === plan.id ? `✓ ${c.active}` : plan.cta}
                </Button>
              </div>
            );
          })}
        </section>

        <section className="animate-rise mt-16" style={{ animationDelay: "0.4s" }}>
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {comparison.title}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
              {comparison.subtitle}
            </p>
          </div>

          <div className="mt-8 overflow-hidden rounded-3xl bg-surface ring-1 ring-border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-border/80 bg-background/50">
                    <th className="p-4 sm:p-5 font-semibold text-muted-foreground w-2/5">
                      {c.title}
                    </th>
                    <th className="p-4 sm:p-5 text-center font-bold">Free</th>
                    <th className="p-4 sm:p-5 text-center font-bold text-accent">Premium</th>
                    <th className="p-4 sm:p-5 text-center font-bold text-accent">Premium Pro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {comparison.features.map((row, idx) => (
                    <tr key={idx} className="transition-colors hover:bg-accent/5">
                      <td className="p-4 sm:p-5 font-medium text-foreground">{row.feature}</td>
                      <td className="p-4 sm:p-5 text-center">
                        {typeof row.free === "boolean" ? (
                          row.free ? (
                            <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent/15 text-accent mx-auto">
                              <Check className="size-3.5" />
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40 font-semibold select-none">—</span>
                          )
                        ) : (
                          <span className="inline-block rounded-full bg-background px-3 py-1 text-xs font-semibold ring-1 ring-border">
                            {row.free}
                          </span>
                        )}
                      </td>
                      <td className="p-4 sm:p-5 text-center bg-accent/[0.02]">
                        {typeof row.premium === "boolean" ? (
                          row.premium ? (
                            <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent/15 text-accent mx-auto">
                              <Check className="size-3.5" />
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40 font-semibold select-none">—</span>
                          )
                        ) : (
                          <span className="inline-block rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                            {row.premium}
                          </span>
                        )}
                      </td>
                      <td className="p-4 sm:p-5 text-center">
                        {typeof row.pro === "boolean" ? (
                          row.pro ? (
                            <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent/20 text-accent mx-auto">
                              <Check className="size-3.5" />
                            </span>
                          ) : (
                            <span className="text-muted-foreground/40 font-semibold select-none">—</span>
                          )
                        ) : (
                          <span className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
                            {row.pro}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <p className="mt-8 text-center text-xs text-muted-foreground">
          {c.note}
        </p>
      </main>
    </div>
  );
}
