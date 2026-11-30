import { createFileRoute } from "@tanstack/react-router";
import { Check, Sparkles } from "lucide-react";
import { useState } from "react";

import { SEO } from "@/components/SEO";
import { SubscriptionNoticeBanner } from "@/components/SubscriptionNoticeBanner";
import { useSettings, LOCALES } from "@/lib/app-settings";
import { useSubscription } from "@/lib/subscription";
import { planContent } from "@/lib/plan-content";
import { buildPremiumStructuredData, PREMIUM_SEO } from "@/lib/seo";
import { Button } from "@/components/ui/button";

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
  const { settings, t } = useSettings();
  const { copy: c, plans, comparison } = planContent(settings.language);
  const locale = LOCALES[settings.language];
  const { sub, subscribe, cancel, isLockedByAdmin } = useSubscription();
  const [period, setPeriod] = useState<"month" | "year">("month");
  const [mobileCompPlan, setMobileCompPlan] = useState<"free" | "premium" | "pro">("premium");
  const activePlan = plans.find((p) => p.id === sub.plan);
  const until = sub.expiresAt ? new Date(sub.expiresAt).toLocaleDateString(locale) : null;

  const seo = PREMIUM_SEO[settings.language];
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  const premiumJsonLd = buildPremiumStructuredData({
    language: settings.language,
    title: seo.title,
    description: seo.description,
    origin,
    plans,
  });

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <SEO
        title={seo.title}
        description={seo.description}
        keywords={seo.keywords}
        imageAlt={seo.imageAlt}
        path="/premium"
        structuredData={premiumJsonLd}
      />
      <main className="mx-auto max-w-6xl px-3.5 py-8 sm:px-6 sm:py-16">
        <SubscriptionNoticeBanner showPremiumLink={false} />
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
          {sub.plan !== "free" && sub.lifetime ? (
            <span className="text-xs text-muted-foreground">{t("sub_lifetime")}</span>
          ) : until ? (
            <span className="text-xs text-muted-foreground">
              {c.until} {until}
              {sub.grantedByAdmin ? "" : ` · ${sub.period === "year" ? c.year : c.month}`}
            </span>
          ) : null}
          {sub.grantedByAdmin && sub.plan !== "free" ? (
            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
              {t("sub_granted_admin")}
            </span>
          ) : null}
          {sub.plan !== "free" && !sub.grantedByAdmin ? (
            <Button
              variant="ghost"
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
            <Button
              variant="ghost"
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
                className={`animate-rise flex h-full flex-col rounded-3xl p-5 ring-1 sm:p-8 ${
                  plan.highlight ? "bg-surface ring-2 ring-accent" : "bg-surface ring-border"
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

                <Button
                  variant="ghost"
                  onClick={() => subscribe(plan.id, period)}
                  disabled={
                    isLockedByAdmin ||
                    (sub.plan === plan.id && (plan.id === "free" || sub.period === period))
                  }
                  className={`mt-8 w-full rounded-full px-6 py-3 text-sm font-semibold transition-opacity ${
                    sub.plan === plan.id
                      ? "cursor-default border border-accent/50 bg-accent/10 text-accent"
                      : isLockedByAdmin
                        ? "cursor-not-allowed border border-border/70 bg-background/40 text-muted-foreground opacity-60"
                        : plan.id === "free"
                          ? "border border-border text-muted-foreground hover:bg-accent/10"
                          : "bg-accent text-accent-foreground hover:opacity-90"
                  }`}
                >
                  {sub.plan === plan.id
                    ? sub.grantedByAdmin
                      ? `✓ ${t("sub_granted_admin")}`
                      : `✓ ${c.active}`
                    : isLockedByAdmin
                      ? t("sub_locked_btn")
                      : plan.cta}
                </Button>
              </div>
            );
          })}
        </section>

        <section className="animate-rise mt-12 sm:mt-16" style={{ animationDelay: "0.4s" }}>
          <div className="text-center">
            <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
              {comparison.title}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
              {comparison.subtitle}
            </p>
          </div>

          {/* Mobile plan-tabbed feature comparison */}
          <div className="mt-6 sm:hidden">
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-surface p-1 ring-1 ring-border">
              {(
                [
                  { id: "free", label: "Free" },
                  { id: "premium", label: "Premium" },
                  { id: "pro", label: "Premium Pro" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileCompPlan(tab.id)}
                  className={`min-h-10 rounded-xl px-2 text-xs font-bold transition-colors ${
                    mobileCompPlan === tab.id
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <ul className="mt-3 divide-y divide-border/60 rounded-2xl bg-surface px-4 ring-1 ring-border">
              {comparison.features.map((row, idx) => {
                const val = row[mobileCompPlan];
                return (
                  <li key={idx} className="flex items-center justify-between gap-3 py-3.5 text-sm">
                    <span className="font-medium text-foreground">{row.feature}</span>
                    <span className="shrink-0">
                      {typeof val === "boolean" ? (
                        val ? (
                          <span className="inline-flex size-6 items-center justify-center rounded-full bg-accent/15 text-accent">
                            <Check className="size-3.5" />
                          </span>
                        ) : (
                          <span className="font-semibold text-muted-foreground/40 select-none">
                            —
                          </span>
                        )
                      ) : (
                        <span className="inline-block rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                          {val}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-8 hidden overflow-hidden rounded-3xl bg-surface ring-1 ring-border sm:block">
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
                            <span className="text-muted-foreground/40 font-semibold select-none">
                              —
                            </span>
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
                            <span className="text-muted-foreground/40 font-semibold select-none">
                              —
                            </span>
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
                            <span className="text-muted-foreground/40 font-semibold select-none">
                              —
                            </span>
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

        <p className="mt-8 text-center text-xs text-muted-foreground">{c.note}</p>
      </main>
    </div>
  );
}
