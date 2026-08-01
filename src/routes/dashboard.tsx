import { Link, createFileRoute } from "@tanstack/react-router";
import { BarChart3, CalendarClock, Check, Lock, TrendingUp, Users } from "lucide-react";
import { useState } from "react";

import { AppNav } from "@/components/AppNav";
import { CURRENCY_SYMBOL, useSettings } from "@/lib/app-settings";
import { useTutorData, type Point } from "@/lib/tutor-data";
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

function Chart({ data, cur }: { data: Point[]; cur: string }) {
  const max = Math.max(1, ...data.map((d) => d.income));
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {cur}
        </div>
        <div className="flex h-40 items-end gap-2">
          {data.map((d) => (
            <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="text-[10px] font-semibold text-muted-foreground">{d.income}</span>
              <div
                className="w-full min-h-1 flex-none rounded-t-md bg-accent transition-all"
                style={{ height: `${Math.max(6, Math.round((d.income / max) * 110))}px` }}
              />
              <span className="text-[11px] text-muted-foreground">{d.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          %
        </div>
        <div className="flex h-40 items-end gap-2">
          {data.map((d) => (
            <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="text-[10px] font-semibold text-muted-foreground">
                {d.attendance}%
              </span>
              <div
                className="w-full min-h-1 flex-none rounded-t-md bg-accent/40 transition-all"
                style={{ height: `${Math.max(6, Math.round(d.attendance * 1.1))}px` }}
              />
              <span className="text-[11px] text-muted-foreground">{d.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { t, settings } = useSettings();
  const { lessons, income, counts, updateStudent, weekSeries, monthSeries, studentStats } =
    useTutorData();
  const { isPro } = useSubscription();
  const [range, setRange] = useState<"week" | "month">("week");
  const cur = CURRENCY_SYMBOL[settings.currency];
  const pad = settings.compact ? "py-2.5" : "py-4";

  const stats = [
    { label: t("stat_today"), value: income.day, hint: counts.day },
    { label: t("stat_week"), value: income.week, hint: counts.week },
    { label: t("stat_month"), value: income.month, hint: counts.month },
  ];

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

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="animate-rise rounded-2xl bg-surface p-6 ring-1 ring-border"
              style={{ animationDelay: `${0.1 * (i + 1)}s` }}
            >
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <TrendingUp className="size-3.5 text-accent" />
                {s.label}
              </div>
              <div className="mt-3 font-display text-3xl font-bold">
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
              <div className="flex rounded-full bg-background/60 p-1 ring-1 ring-border">
                {(["week", "month"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setRange(r)}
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
            ) : null}
          </div>

          {isPro ? (
            <Chart data={range === "week" ? weekSeries : monthSeries} cur={cur} />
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
          style={{ animationDelay: "0.4s" }}
        >
          <div className="mb-5 flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
              <Users className="size-4 text-accent" />
            </div>
            <h2 className="font-display text-lg font-bold">{t("students_stats")}</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: t("students_regular"), value: studentStats.regular },
              { label: t("students_new"), value: studentStats.fresh },
              { label: "%", value: `${studentStats.newShare}%` },
            ].map((b) => (
              <div key={b.label} className="rounded-xl border border-border/60 p-4">
                <div className="font-display text-2xl font-bold">{b.value}</div>
                <div className="mt-1 text-xs text-muted-foreground">{b.label}</div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-background/60">
            <div className="bg-accent" style={{ width: `${100 - studentStats.newShare}%` }} />
            <div className="bg-accent/40" style={{ width: `${studentStats.newShare}%` }} />
          </div>
        </section>

        <section
          className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.45s" }}
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
              <CalendarClock className="size-4 text-accent" />
            </div>
            <h2 className="font-display text-lg font-bold">{t("lessons_title")}</h2>
          </div>
          <ul className="divide-y divide-border/60">
            {lessons.map((l) => (
              <li
                key={l.id}
                className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 ${pad} first:pt-0 last:pb-0`}
              >
                <span className="shrink-0 font-display text-sm font-bold text-accent">
                  {l.time}
                </span>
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
