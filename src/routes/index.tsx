import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AuthDialog } from "@/components/AuthDialog";
import { InstallAppTrigger } from "@/components/InstallAppTrigger";
import { LanguagePicker } from "@/components/LanguagePicker";
import { SEO } from "@/components/SEO";
import { useAccount } from "@/lib/account";
import { useAuth } from "@/lib/auth";
import { buildResetNavigationOptions, parseRecoveryParams } from "@/lib/auth-recovery";
import {
  canRevealLandingOnEntry,
  entryState,
  RETURNING_ACCOUNT_KEY,
  shouldRenderLanding,
} from "@/lib/entry-state";
import { planContent } from "@/lib/plan-content";
import { FAQ } from "@/lib/faq";
import { useSettings } from "@/lib/app-settings";
import { buildLandingStructuredData, LANDING_FAQ_COPY, LANDING_SEO } from "@/lib/seo";
import {
  CalendarClock,
  ChevronDown,
  GraduationCap,
  BookOpenCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>) => ({
    signup:
      search.signup === true ||
      search.signup === "true" ||
      search.signup === "1" ||
      search.signup === 1
        ? true
        : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Digital Tutor — учёт уроков, учеников и дохода для репетиторов" },
      {
        name: "description",
        content:
          "Приложение для репетиторов любого предмета: расписание уроков, карточки учеников, домашние задания и автоматический подсчёт дохода. До 3 учеников бесплатно.",
      },
      {
        property: "og:title",
        content: "Digital Tutor — приложение для репетиторов любого предмета",
      },
      {
        property: "og:description",
        content:
          "Уроки, ученики, домашние задания и доход в одном приложении. До 3 учеников — бесплатно.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const featureConfigs: {
  id: string;
  icon: LucideIcon;
  titleKey: string;
  textKey: string;
  delay: string;
}[] = [
  {
    id: "f1",
    icon: CalendarClock,
    titleKey: "landing_feat_1_title",
    textKey: "landing_feat_1_text",
    delay: "0.3s",
  },
  {
    id: "f2",
    icon: GraduationCap,
    titleKey: "landing_feat_2_title",
    textKey: "landing_feat_2_text",
    delay: "0.4s",
  },
  {
    id: "f3",
    icon: BookOpenCheck,
    titleKey: "landing_feat_3_title",
    textKey: "landing_feat_3_text",
    delay: "0.5s",
  },
  {
    id: "f4",
    icon: TrendingUp,
    titleKey: "landing_feat_4_title",
    textKey: "landing_feat_4_text",
    delay: "0.6s",
  },
];

const subjectKeys = [
  "landing_subj_1",
  "landing_subj_2",
  "landing_subj_3",
  "landing_subj_4",
  "landing_subj_5",
  "landing_subj_6",
  "landing_subj_7",
  "landing_subj_8",
  "landing_subj_9",
  "landing_subj_10",
];

const stepConfigs = [
  { id: "s1", titleKey: "landing_step_1_title", textKey: "landing_step_1_text" },
  { id: "s2", titleKey: "landing_step_2_title", textKey: "landing_step_2_text" },
  { id: "s3", titleKey: "landing_step_3_title", textKey: "landing_step_3_text" },
];

const highlightConfigs = [
  { id: "h1", valueKey: "landing_hl_1_val", labelKey: "landing_hl_1_lbl" },
  { id: "h2", valueKey: "landing_hl_2_val", labelKey: "landing_hl_2_lbl" },
  { id: "h3", valueKey: "landing_hl_3_val", labelKey: "landing_hl_3_lbl" },
];

function Index() {
  const { signup } = Route.useSearch();
  const { settings, update, t } = useSettings();
  const { copy: pricing, plans } = planContent(settings.language);
  const [authOpen, setAuthOpen] = useState(Boolean(signup));
  const [authMode, setAuthMode] = useState<"in" | "up">("up");
  const [showLanding, setShowLanding] = useState(false);
  const { account, ready, unlocked, onboardedReady } = useAccount();
  const { recovery } = useAuth();
  const navigate = useNavigate();
  const [returning, setReturning] = useState<boolean | null>(null);
  useEffect(() => {
    setReturning(localStorage.getItem(RETURNING_ACCOUNT_KEY) === "true");
  }, []);
  useEffect(() => {
    if (signup) {
      setAuthMode("up");
      setAuthOpen(true);
    }
  }, [signup]);
  const entry = entryState({
    ready: ready && returning !== null,
    returning: returning === true,
    signedIn: Boolean(account),
    askPassword: settings.askPassword,
    unlocked,
  });
  const needsOnboarding = Boolean(account && onboardedReady && !account.onboarded && !recovery);
  const canRevealLanding = canRevealLandingOnEntry({ entry, signedIn: Boolean(account) });
  const renderLanding = shouldRenderLanding({
    entry,
    signedIn: Boolean(account),
    showLanding,
  });

  useEffect(() => {
    const parsed =
      typeof window !== "undefined"
        ? parseRecoveryParams(window.location.search, window.location.hash, "/")
        : null;
    if (recovery || parsed?.hasRecoverySignal) {
      const target =
        typeof window !== "undefined"
          ? buildResetNavigationOptions(window.location.search, window.location.hash)
          : { to: "/reset-password" as const, replace: true as const };
      void navigate(target as never);
      return;
    }
    if (entry === "dashboard" && !authOpen && onboardedReady && !needsOnboarding) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [entry, authOpen, onboardedReady, needsOnboarding, recovery, navigate]);

  const openAuth = (mode: "in" | "up") => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  if (needsOnboarding) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-surface blur-2xl"
        />
        <div className="relative px-6 py-6 font-display text-xl font-bold">Digital Tutor</div>
        <AuthDialog onClose={() => {}} />
      </div>
    );
  }

  if (!renderLanding) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-surface blur-2xl"
        />
        <div className="relative px-6 py-6 font-display text-xl font-bold">Digital Tutor</div>
        {entry === "loading" ? (
          <div className="relative flex min-h-[60vh] items-center justify-center px-4">
            <div className="rounded-2xl border border-border/60 bg-surface/80 px-6 py-4 text-sm text-muted-foreground shadow-lg">
              Digital Tutor…
            </div>
          </div>
        ) : null}
        {entry === "signin" || authOpen || (Boolean(account) && !onboardedReady) ? (
          <AuthDialog
            initialMode={authOpen && !account ? authMode : "in"}
            onClose={() => {
              setAuthOpen(false);
              if (canRevealLanding) setShowLanding(true);
            }}
          />
        ) : null}
      </div>
    );
  }

  const seo = LANDING_SEO[settings.language];
  const faqCopy = LANDING_FAQ_COPY[settings.language];
  const faqGroups = FAQ[settings.language];
  const origin = typeof window !== "undefined" ? window.location.origin : undefined;
  const landingJsonLd = buildLandingStructuredData({
    language: settings.language,
    description: seo.description,
    origin,
    plans,
    faqGroups,
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEO
        title={seo.title}
        description={seo.description}
        keywords={seo.keywords}
        imageAlt={seo.imageAlt}
        path="/"
        structuredData={landingJsonLd}
      />
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:flex sm:justify-between sm:gap-4 sm:px-6">
          <div className="min-w-0 truncate font-display text-xl font-bold tracking-tight whitespace-nowrap">
            Digital Tutor
          </div>
          <div className="hidden gap-8 text-sm font-medium text-muted-foreground md:flex">
            <a href="#features" className="whitespace-nowrap transition-colors hover:text-accent">
              {t("landing_nav_features")}
            </a>
            <a href="#premium" className="whitespace-nowrap transition-colors hover:text-accent">
              {t("landing_nav_plans")}
            </a>
          </div>
          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <LanguagePicker
              value={settings.language}
              onChange={(language) => update({ language })}
            />
            <button
              onClick={() => openAuth("in")}
              className="whitespace-nowrap text-sm font-semibold text-accent transition-colors hover:text-foreground"
            >
              {t("landing_nav_signin")}
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20 md:py-32">
        <section className="relative mb-16 flex flex-col items-center text-center sm:mb-28 md:mb-32">
          <div className="animate-hero-glow pointer-events-none absolute -top-24 left-1/2 -z-10 h-64 w-96 -translate-x-1/2 rounded-full bg-accent/20" />

          <h1
            className="animate-rise max-w-4xl text-balance font-display text-3xl font-extrabold tracking-tight sm:text-5xl md:text-7xl"
            style={{ animationDuration: "0.8s" }}
          >
            {t("landing_hero_title")}
          </h1>

          <p
            className="animate-rise mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:mt-8 sm:text-lg"
            style={{ animationDelay: "0.1s", animationDuration: "0.8s" }}
          >
            {t("landing_hero_sub")}
          </p>

          <div
            className="animate-rise mt-8 flex w-full flex-col items-center gap-3 sm:mt-12 sm:w-auto sm:gap-4"
            style={{ animationDelay: "0.2s", animationDuration: "0.8s" }}
          >
            <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row sm:justify-center">
              <button
                onClick={() => openAuth("up")}
                className="group relative inline-flex w-full max-w-xs items-center justify-center overflow-hidden rounded-xl bg-accent px-8 py-4 text-sm font-bold tracking-wide text-accent-foreground transition-transform active:scale-95 sm:w-auto sm:px-10"
              >
                <span className="relative z-10">{t("landing_hero_cta")}</span>
                <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-foreground/10 to-transparent transition-transform duration-500 group-hover:translate-x-full" />
              </button>
              <InstallAppTrigger variant="landing" />
            </div>
            <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground/60">
              {t("landing_hero_free_note")}
            </span>
          </div>
        </section>

        <section id="features" className="mb-16 sm:mb-28 md:mb-40">
          <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {featureConfigs.map(({ id, icon: Icon, titleKey, textKey, delay }) => (
              <div
                key={id}
                className="animate-rise rounded-2xl bg-surface p-5 ring-1 ring-border transition-all hover:-translate-y-1 hover:ring-accent/40 sm:p-8"
                style={{ animationDelay: delay }}
              >
                <div className="mb-6 flex size-10 items-center justify-center rounded-lg bg-accent/10">
                  <Icon className="size-5 text-accent" strokeWidth={2} />
                </div>
                <h3 className="font-display text-lg font-bold">{t(titleKey)}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t(textKey)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-16 sm:mb-28 md:mb-40">
          <div className="mb-8 text-center sm:mb-10">
            <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              {t("landing_subjects_title")}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">{t("landing_subjects_sub")}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {subjectKeys.map((key) => (
              <span
                key={key}
                className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground sm:px-4 sm:py-2"
              >
                {t(key)}
              </span>
            ))}
          </div>

          <div className="mt-10 grid gap-3.5 sm:mt-14 sm:gap-4 md:grid-cols-3">
            {stepConfigs.map((step, i) => (
              <div key={step.id} className="rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-8">
                <div className="font-display text-3xl font-extrabold text-accent/30 sm:text-4xl">
                  0{i + 1}
                </div>
                <h3 className="mt-3 font-display text-lg font-bold sm:mt-4">{t(step.titleKey)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t(step.textKey)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2 rounded-3xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:gap-4 sm:p-8">
            {highlightConfigs.map((h) => (
              <div key={h.id} className="text-center">
                <div className="font-display text-xl font-extrabold sm:text-3xl">
                  {t(h.valueKey)}
                </div>
                <div className="mt-1 text-[11px] text-muted-foreground sm:text-xs">
                  {t(h.labelKey)}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="premium">
          <div className="mb-8 text-center sm:mb-10">
            <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              {pricing.title}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">{pricing.subtitle}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((plan, i) => (
              <div
                key={plan.name}
                className={`animate-rise relative flex flex-col rounded-3xl bg-surface p-6 ring-1 transition-all hover:-translate-y-1 sm:p-8 ${
                  plan.highlight ? "ring-accent/60" : "ring-border hover:ring-accent/40"
                }`}
                style={{ animationDelay: `${0.6 + i * 0.1}s` }}
              >
                {plan.highlight ? (
                  <span className="absolute -top-3 left-8 rounded-full bg-accent px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent-foreground">
                    {pricing.popular}
                  </span>
                ) : null}
                <h3 className="font-display text-xl font-bold">{plan.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>
                <div className="mt-6 flex items-end gap-2">
                  <span className="font-display text-3xl font-extrabold">
                    {plan.month.toLocaleString("en-US")} ₴
                  </span>
                  <span className="pb-1 text-xs font-semibold uppercase tracking-wider text-accent">
                    {pricing.perMonth}
                  </span>
                </div>
                <ul className="my-8 space-y-4">
                  {plan.perks.map((perk) => (
                    <li key={perk} className="flex items-center gap-3 text-sm">
                      <div className="dot-glow size-1.5 shrink-0 rounded-full bg-accent" />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to={plan.name === "Free" ? "/dashboard" : "/premium"}
                  onClick={(e) => {
                    if (plan.name === "Free") {
                      e.preventDefault();
                      openAuth("up");
                    }
                  }}
                  className={`mt-auto block w-full rounded-xl py-4 text-center text-sm font-bold transition-all ${
                    plan.highlight
                      ? "bg-accent text-accent-foreground hover:opacity-90"
                      : "border border-accent/40 bg-accent/10 hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">{pricing.note}</p>
        </section>

        <section id="faq" aria-labelledby="landing-faq-heading" className="mt-20 sm:mt-28">
          <div className="mb-8 text-center sm:mb-10">
            <h2
              id="landing-faq-heading"
              className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl"
            >
              {faqCopy.title}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">{faqCopy.subtitle}</p>
          </div>
          <div className="mx-auto grid max-w-4xl gap-6">
            {faqGroups.map((group) => (
              <div key={group.title} className="space-y-3">
                <h3 className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {group.title}
                </h3>
                <div className="grid gap-3">
                  {group.items.map((item) => (
                    <details
                      key={item.q}
                      className="group rounded-2xl bg-surface px-5 py-4 ring-1 ring-border transition-colors open:ring-accent/40"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-foreground sm:text-base">
                        <span>{item.q}</span>
                        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                      </summary>
                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                    </details>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl border-t border-border/20 px-6 py-12">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="font-display text-sm font-bold tracking-tight text-foreground/40">
            Digital Tutor © 2026
          </div>
          <div className="flex flex-wrap justify-center gap-4 text-xs font-medium text-muted-foreground/60 sm:gap-6">
            <Link to="/terms" className="transition-colors hover:text-foreground">
              {t("landing_footer_terms")}
            </Link>
            <Link to="/privacy" className="transition-colors hover:text-foreground">
              {t("landing_footer_privacy")}
            </Link>
            <Link to="/refund" className="transition-colors hover:text-foreground">
              {t("landing_footer_refund")}
            </Link>
          </div>
        </div>
      </footer>
      {authOpen ? <AuthDialog initialMode={authMode} onClose={() => setAuthOpen(false)} /> : null}
    </div>
  );
}
