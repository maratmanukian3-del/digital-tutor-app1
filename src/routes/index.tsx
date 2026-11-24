import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { AuthDialog } from "@/components/AuthDialog";
import { useAccount } from "@/lib/account";
import { entryState, RETURNING_ACCOUNT_KEY } from "@/lib/entry-state";
import { planContent } from "@/lib/plan-content";
import { LANGUAGES, useSettings } from "@/lib/app-settings";
import {
  CalendarClock,
  GraduationCap,
  BookOpenCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Digital Tutor — учёт уроков, учеников и дохода для репетиторов" },
      {
        name: "description",
        content:
          "Приложение для репетиторов любого предмета: расписание уроков, карточки учеников, домашние задания и автоматический подсчёт дохода. До 3 учеников бесплатно.",
      },
      { property: "og:title", content: "Digital Tutor — приложение для репетиторов любого предмета" },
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

const features: { icon: LucideIcon; title: string; text: string; delay: string }[] = [
  {
    icon: CalendarClock,
    title: "Сегодняшние уроки",
    text: "Расписание дня, напоминания о ближайших занятиях и быстрый доступ к материалам.",
    delay: "0.3s",
  },
  {
    icon: GraduationCap,
    title: "Карточки учеников",
    text: "Возраст, предмет и уровень, цена урока, история занятий и личные заметки.",
    delay: "0.4s",
  },
  {
    icon: BookOpenCheck,
    title: "Домашние задания",
    text: "Текст, фото или PDF, отметка о выполнении и архив сданных работ.",
    delay: "0.5s",
  },
  {
    icon: TrendingUp,
    title: "Доход",
    text: "Заработок за день, неделю и месяц считается автоматически после урока.",
    delay: "0.6s",
  },
];

const subjects = [
  "Английский",
  "Математика",
  "Украинский",
  "Физика",
  "Химия",
  "Программирование",
  "Музыка",
  "История",
  "Подготовка к экзаменам",
  "Любой предмет",
];

const steps = [
  {
    title: "Добавьте учеников",
    text: "Имя, предмет, цена урока, время и дни недели — всё в одной карточке.",
  },
  {
    title: "Ведите уроки",
    text: "Расписание строится автоматически, проведённые уроки отмечаются в один тап.",
  },
  {
    title: "Смотрите доход",
    text: "День, неделя, месяц и аналитика по дням считаются без калькулятора и таблиц.",
  },
];

const highlights = [
  { value: "0 ₴", label: "Старт бесплатно, без карты" },
  { value: "1 мин", label: "Настройка первого ученика" },
  { value: "24/7", label: "Данные всегда под рукой" },
];

function Index() {
  const { settings, update } = useSettings();
  const { copy: pricing, plans } = planContent(settings.language);
  const [authOpen, setAuthOpen] = useState(false);
  const { account, ready, unlocked } = useAccount();
  const navigate = useNavigate();
  const [returning, setReturning] = useState<boolean | null>(null);
  useEffect(() => { setReturning(localStorage.getItem(RETURNING_ACCOUNT_KEY) === "true"); }, []);
  const entry = entryState({ ready: ready && returning !== null, returning: returning === true, signedIn: Boolean(account), askPassword: settings.askPassword, unlocked });
  const needsOnboarding = Boolean(account && !account.onboarded);

  useEffect(() => {
    if (entry === "dashboard" && !authOpen && !needsOnboarding) {
      void navigate({ to: "/dashboard", replace: true });
    }
  }, [entry, authOpen, needsOnboarding, navigate]);

  if (needsOnboarding) {
    return (
      <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-surface blur-2xl" />
        <div className="relative px-6 py-6 font-display text-xl font-bold">Digital Tutor</div>
        <AuthDialog onClose={() => {}} />
      </div>
    );
  }

  if (entry !== "landing") {
    return (
      <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-surface blur-2xl" />
        <div className="relative px-6 py-6 font-display text-xl font-bold">Digital Tutor</div>
        {entry === "signin" || authOpen ? (
          <AuthDialog
            initialMode={authOpen && !account ? "up" : "in"}
            onClose={() => setAuthOpen(false)}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 sm:flex sm:justify-between">
          <div className="truncate font-display text-xl font-bold tracking-tight">Digital Tutor</div>
          <div className="hidden gap-8 text-sm font-medium text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-accent">
              Возможности
            </a>
            <a href="#premium" className="transition-colors hover:text-accent">
              Тарифы
            </a>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <select
              aria-label="Language"
              value={settings.language}
              onChange={(e) => update({ language: e.target.value as typeof settings.language })}
              className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.short}
                </option>
              ))}
            </select>
            <button
              onClick={() => setAuthOpen(true)}
              className="text-sm font-semibold text-accent transition-colors hover:text-foreground"
            >
              Войти
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-6 py-20 md:py-32">
        <section className="relative mb-28 flex flex-col items-center text-center md:mb-32">
          <div className="animate-hero-glow pointer-events-none absolute -top-24 left-1/2 -z-10 h-64 w-96 -translate-x-1/2 rounded-full bg-accent/20" />

          <h1
            className="animate-rise max-w-4xl text-balance font-display text-4xl font-extrabold tracking-tight sm:text-5xl md:text-7xl"
            style={{ animationDuration: "0.8s" }}
          >
            Профессиональный учёт для преподавателей
          </h1>

          <p
            className="animate-rise mt-8 max-w-2xl text-pretty text-lg leading-relaxed text-muted-foreground"
            style={{ animationDelay: "0.1s", animationDuration: "0.8s" }}
          >
            Система учёта для репетиторов любого предмета — математика, языки, музыка,
            подготовка к экзаменам. Забудьте о таблицах и заметках.
          </p>

          <div
            className="animate-rise mt-12 flex flex-col items-center gap-4"
            style={{ animationDelay: "0.2s", animationDuration: "0.8s" }}
          >
            <button
              onClick={() => setAuthOpen(true)}
              className="group relative inline-flex items-center justify-center overflow-hidden rounded-xl bg-accent px-10 py-4 text-sm font-bold tracking-wide text-accent-foreground transition-transform active:scale-95"
            >
              <span className="relative z-10">Начать бесплатно</span>
              <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-foreground/10 to-transparent transition-transform duration-500 group-hover:translate-x-full" />
            </button>
            <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground/60">
              До 3 учеников — бесплатно
            </span>
          </div>
        </section>

        <section id="features" className="mb-28 md:mb-40">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, text, delay }) => (
              <div
                key={title}
                className="animate-rise rounded-2xl bg-surface p-8 ring-1 ring-border transition-all hover:-translate-y-1 hover:ring-accent/40"
                style={{ animationDelay: delay }}
              >
                <div className="mb-6 flex size-10 items-center justify-center rounded-lg bg-accent/10">
                  <Icon className="size-5 text-accent" strokeWidth={2} />
                </div>
                <h3 className="font-display text-lg font-bold">{title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mb-28 md:mb-40">
          <div className="mb-10 text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Для репетиторов любого предмета
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              Вы сами задаёте предмет, уровень и цену — приложение подстраивается под вас.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {subjects.map((s) => (
              <span
                key={s}
                className="rounded-full border border-border bg-surface px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
              >
                {s}
              </span>
            ))}
          </div>

          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {steps.map((step, i) => (
              <div key={step.title} className="rounded-2xl bg-surface p-8 ring-1 ring-border">
                <div className="font-display text-4xl font-extrabold text-accent/30">
                  0{i + 1}
                </div>
                <h3 className="mt-4 font-display text-lg font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 rounded-3xl bg-surface p-8 ring-1 ring-border sm:grid-cols-3">
            {highlights.map((h) => (
              <div key={h.label} className="text-center">
                <div className="font-display text-3xl font-extrabold">{h.value}</div>
                <div className="mt-1 text-xs text-muted-foreground">{h.label}</div>
              </div>
            ))}
          </div>
        </section>


        <section id="premium">
          <div className="mb-10 text-center">
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {pricing.title}
            </h2>
            <p className="mt-3 text-sm text-muted-foreground">
              {pricing.subtitle}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {plans.map((plan, i) => (
              <div
                key={plan.name}
                className={`animate-rise relative flex flex-col rounded-3xl bg-surface p-8 ring-1 transition-all hover:-translate-y-1 ${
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
                  <span className="font-display text-3xl font-extrabold">{plan.month.toLocaleString()} ₴</span>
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
                      setAuthOpen(true);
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

          <p className="mt-8 text-center text-xs text-muted-foreground">
            {pricing.note}
          </p>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl border-t border-border/20 px-6 py-12">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="font-display text-sm font-bold tracking-tight text-foreground/40">
            Digital Tutor © 2026
          </div>
          <div className="flex gap-6 text-xs font-medium text-muted-foreground/60">
            <a href="#" className="transition-colors hover:text-foreground">
              Условия использования
            </a>
            <a href="#" className="transition-colors hover:text-foreground">
              Конфиденциальность
            </a>
          </div>
        </div>
      </footer>
      {authOpen ? <AuthDialog onClose={() => setAuthOpen(false)} /> : null}
    </div>
  );
}
