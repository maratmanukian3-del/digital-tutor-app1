import { Link, createFileRoute } from "@tanstack/react-router";
import { BarChart3, CalendarClock, Check, ChevronLeft, ChevronRight, Lock, TrendingUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AppNav } from "@/components/AppNav";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import {
  addDays,
  buildPoints,
  lessonTimePassed,
  startOfWeek,
  useTutorData,
  type Point,
} from "@/lib/tutor-data";
import { useSubscription } from "@/lib/subscription";

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Кабинет репетитора — TutorFlow" },
      {
        name: "description",
        content: "Расписание на сегодня и статистика дохода репетитора английского.",
      },
      { property: "og:title", content: "Кабинет репетитора — TutorFlow" },
      { property: "og:description", content: "Уроки дня и доход в одном экране." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

function Analytics({
  data,
  cur,
  t,
  dense,
}: {
  data: Point[];
  cur: string;
  t: (k: string) => string;
  dense: boolean;
}) {
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(1, ...data.map((d) => d.income));
  const total = data.reduce((s, d) => s + d.income, 0);
  const withLessons = data.filter((d) => d.entries.length);
  const avg = withLessons.length ? Math.round(total / withLessons.length) : 0;
  const best = data.reduce((a, b) => (b.income > a.income ? b : a), data[0]);
  const point = data.find((d) => d.date === active) ?? null;
  const fmt = (n: number) => `${n.toLocaleString("uk-UA")} ${cur}`;

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: t("an_total"), value: fmt(total) },
          { label: t("an_avg"), value: fmt(avg) },
          { label: t("an_best"), value: best && best.income ? `${best.label} · ${fmt(best.income)}` : "—" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-border/60 p-4">
            <div className="text-xs text-muted-foreground">{s.label}</div>
            <div className="mt-1 font-display text-lg font-bold">{s.value}</div>
          </div>
        ))}
      </div>

      <p className="mt-5 text-xs text-muted-foreground">{t("an_hint")}</p>

      <div className={`mt-3 flex items-end overflow-x-auto ${dense ? "h-40 gap-0.5" : "h-48 gap-2"}`}>
        {data.map((d) => {
          const on = d.date === active;
          return (
            <button
              key={d.date}
              onClick={() => setActive(on ? null : d.date)}
              aria-pressed={on}
              className={`flex h-full cursor-pointer flex-col items-center justify-end rounded-lg py-1 transition-colors hover:bg-accent/10 ${
                dense ? "min-w-[14px] flex-1 gap-0.5 px-0" : "flex-1 gap-1.5 px-1"
              }`}
            >
              {!dense ? (
                <span className="text-[10px] font-semibold">{d.income.toLocaleString("uk-UA")}</span>
              ) : null}
              <div
                className={`w-full min-h-1 flex-none rounded-t-md transition-all ${
                  on ? "bg-accent" : d.income ? "bg-accent/60" : "bg-border/60"
                }`}
                style={{ height: `${Math.max(4, Math.round((d.income / max) * (dense ? 100 : 110)))}px` }}
              />
              {!dense ? (
                <span className="text-[10px] text-muted-foreground">{d.attendance}%</span>
              ) : null}
              <span
                className={`${dense ? "text-[8px]" : "text-[11px]"} ${
                  on ? "font-bold text-accent" : "text-muted-foreground"
                }`}
              >
                {d.label}
              </span>
            </button>
          );
        })}
      </div>

      {point ? (
        <div className="mt-5 rounded-xl border border-border/60 bg-background/40 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="font-display text-sm font-bold">
              {point.date} · {t("an_detail")}
            </div>
            <button
              onClick={() => setActive(null)}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              {t("an_close")}
            </button>
          </div>
          {point.entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("schedule_empty")}</p>
          ) : (
            <>
              <ul className="divide-y divide-border/60">
                {point.entries.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{e.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {e.time} · {t("level")} {e.level}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          e.attended
                            ? "bg-accent/15 text-accent"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {e.attended ? t("an_attended") : t("pending")}
                      </span>
                      <span className="text-sm font-semibold">{fmt(e.amount)}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 text-sm font-bold">
                <span>{t("an_sum")}</span>
                <span>{fmt(point.income)}</span>
              </div>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

function Dashboard() {
  const { t, settings, update } = useSettings();
  const { students, lessons, income, counts, updateStudent } = useTutorData();
  const { isPro } = useSubscription();

  const [range, setRange] = useState<"week" | "month">("week");
  /** сдвиг периода: 0 — текущий, -1 — предыдущий */
  const [offset, setOffset] = useState(0);

  const cur = CURRENCY_SYMBOL[settings.currency];
  const pad = settings.compact ? "py-2.5" : "py-4";
  const locale = LOCALES[settings.language];

  // Автоотметка проведённых уроков
  useEffect(() => {
    if (!settings.autoDone) return;
    const run = () => {
      lessons.forEach((l) => {
        if (!l.done && lessonTimePassed(l.time)) updateStudent(l.id, { done: true });
      });
    };
    run();
    const id = window.setInterval(run, 60_000);
    return () => window.clearInterval(id);
  }, [settings.autoDone, lessons, updateStudent]);

  const { points, periodLabel } = useMemo(() => {
    const now = new Date();
    if (range === "week") {
      const from = addDays(startOfWeek(now, settings.weekStart), offset * 7);
      const to = addDays(from, 6);
      const month = to.toLocaleDateString(locale, { month: "long" });
      return {
        points: buildPoints(students, from, to, new Set(students.filter((s) => s.done).map((s) => s.id))),
        periodLabel: `${from.getDate()}–${to.getDate()} ${month} ${to.getFullYear()}`,
      };
    }
    const from = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const to = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
    const month = from.toLocaleDateString(locale, { month: "long" });
    return {
      points: buildPoints(students, from, to, new Set(students.filter((s) => s.done).map((s) => s.id))),
      periodLabel: `1–${to.getDate()} ${month} ${from.getFullYear()}`,
    };
  }, [students, range, offset, settings.weekStart, locale]);

  const stats = [
    { label: t("stat_today"), value: income.day, hint: counts.day },
    { label: t("stat_week"), value: income.week, hint: counts.week },
    { label: t("stat_month"), value: income.month, hint: counts.month },
  ];

  const statsClass =
    settings.cardLayout === "list"
      ? "mt-8 grid gap-4"
      : settings.cardLayout === "compact"
        ? "mt-8 grid grid-cols-3 gap-2"
        : "mt-8 grid gap-4 sm:grid-cols-3";
  const cardPad = settings.cardLayout === "compact" ? "p-4" : "p-6";
  const valueSize = settings.cardLayout === "compact" ? "text-xl" : "text-3xl";

  const doneCount = lessons.filter((l) => l.done).length;

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <AppNav />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t("dashboard_title")}
        </h1>
        <p className="animate-rise mt-2 text-sm text-muted-foreground">
          {lessons.length} · {t("lessons_title").toLowerCase()} · {doneCount} {t("done").toLowerCase()}
        </p>

        <section className={statsClass}>
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`animate-rise rounded-2xl bg-surface ${cardPad} ring-1 ring-border`}
              style={{ animationDelay: `${0.1 * (i + 1)}s` }}
            >
              <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <TrendingUp className="size-3.5 shrink-0 text-accent" />
                {s.label}
              </div>
              <div className={`mt-3 font-display font-bold ${valueSize}`}>
                {s.value.toLocaleString("uk-UA")} {cur}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {s.hint} · {t("lessons_title").toLowerCase()}
              </div>
            </div>
          ))}
        </section>

        <section
          className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.35s" }}
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                <BarChart3 className="size-4 text-accent" />
              </div>
              <h2 className="font-display text-lg font-bold">{t("analytics_title")}</h2>
            </div>
            {isPro ? (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-full bg-background/60 p-1 ring-1 ring-border">
                  <button
                    onClick={() => setOffset((o) => o - 1)}
                    aria-label={t("period_prev")}
                    className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    onClick={() => setOffset(0)}
                    className="px-2 text-xs font-semibold capitalize"
                  >
                    {periodLabel}
                  </button>
                  <button
                    onClick={() => setOffset((o) => o + 1)}
                    aria-label={t("period_next")}
                    className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
                <div className="flex rounded-full bg-background/60 p-1 ring-1 ring-border">
                  {(["week", "month"] as const).map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        setRange(r);
                        setOffset(0);
                      }}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                        range === r
                          ? "bg-accent text-accent-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {r === "week" ? t("chart_week") : t("chart_month")}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {isPro ? (
            <Analytics data={points} cur={cur} t={t} dense={range === "month"} />
          ) : (
            <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border p-6">
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Lock className="size-4" /> {t("analytics_locked")}
              </p>
              <Link
                to="/premium"
                className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                {t("analytics_cta")}
              </Link>
            </div>
          )}
        </section>

        <section
          className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.45s" }}
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                <CalendarClock className="size-4 text-accent" />
              </div>
              <h2 className="font-display text-lg font-bold">{t("lessons_title")}</h2>
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              {t("auto_done")}
              <button
                role="switch"
                aria-checked={settings.autoDone}
                onClick={() => update({ autoDone: !settings.autoDone })}
                className={`flex h-6 w-11 items-center rounded-full p-0.5 transition-colors ${
                  settings.autoDone ? "bg-accent" : "bg-border"
                }`}
              >
                <span
                  className={`size-5 rounded-full bg-background transition-transform ${
                    settings.autoDone ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </label>
          </div>
          <ul className="divide-y divide-border/60">
            {lessons.map((l) => (
              <li
                key={l.id}
                className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 ${pad} first:pt-0 last:pb-0`}
              >
                <span className="shrink-0 font-display text-sm font-bold text-accent">{l.time}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{l.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {t("level")} {l.level} · {l.price.toLocaleString("uk-UA")} {cur}
                  </span>
                </span>
                {l.done ? (
                  <button
                    onClick={() => updateStudent(l.id, { done: false })}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent"
                  >
                    <Check className="size-3" /> {t("done")}
                  </button>
                ) : (
                  <button
                    onClick={() => updateStudent(l.id, { done: true })}
                    className="shrink-0 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold transition-colors hover:bg-accent hover:text-accent-foreground"
                  >
                    {t("mark")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
