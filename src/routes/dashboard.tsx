import { Link, createFileRoute } from "@tanstack/react-router";
import {
  BarChart3,
  BookOpen,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  RotateCcw,
  TrendingUp,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { QuickHomeworkDialog, RescheduleLessonDialog } from "@/components/DashboardDialogs";
import { SEO } from "@/components/SEO";
import { SubscriptionNoticeBanner } from "@/components/SubscriptionNoticeBanner";
import { formatIsoToDisplay } from "@/components/ui/date-picker";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { formatTimeInterval } from "@/lib/lesson-time";
import { ROUTE_SEO } from "@/lib/seo";
import { useSubscription } from "@/lib/subscription";
import {
  addDays,
  buildPoints,
  iso,
  lessonTimePassed,
  startOfWeek,
  useTutorData,
  type Point,
  type ScheduledStudent,
  type Student,
} from "@/lib/tutor-data";

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Кабинет репетитора — Digital Tutor" },
      {
        name: "description",
        content: "Расписание на сегодня и статистика дохода репетитора.",
      },
      { property: "og:title", content: "Кабинет репетитора — Digital Tutor" },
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
  todayKey,
  onToggleLesson,
}: {
  data: Point[];
  cur: string;
  t: (k: string) => string;
  dense: boolean;
  todayKey: string;
  onToggleLesson: (id: string, dateKey: string, done: boolean) => void;
}) {
  const { settings } = useSettings();
  const locale = LOCALES[settings.language];
  const [active, setActive] = useState<string | null>(null);
  const maxLessons = Math.max(1, ...data.map((d) => d.entries.length));
  const total = data.reduce((s, d) => s + d.income, 0);
  const withLessons = data.filter((d) => d.entries.length);
  const avg = withLessons.length ? Math.round(total / withLessons.length) : 0;
  const best = data.reduce((a, b) => (b.income > a.income ? b : a), data[0]);
  const point = data.find((d) => d.date === active) ?? null;
  const fmt = (n: number) => `${n.toLocaleString(locale)} ${cur}`;

  return (
    <div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { label: t("an_total"), value: fmt(total) },
          { label: t("an_avg"), value: fmt(avg) },
          {
            label: t("an_best"),
            value: best && best.income ? `${best.label} · ${fmt(best.income)}` : "—",
          },
        ].map((s) => (
          <div key={s.label} className="min-w-0 rounded-xl border border-border/60 p-2.5 sm:p-4">
            <div className="truncate text-[11px] text-muted-foreground sm:text-xs">{s.label}</div>
            <div className="mt-1 truncate font-display text-sm font-bold tabular-nums sm:text-lg">
              {s.value}
            </div>
          </div>
        ))}
      </div>

      <p className="mt-5 text-xs text-muted-foreground">{t("an_hint")}</p>

      <div
        className={`mt-3 flex items-end overflow-x-auto ${dense ? "h-40 gap-0.5" : "h-52 gap-2"}`}
      >
        {data.map((d) => {
          const on = d.date === active;
          const loadCount = d.entries.length;
          const hasLessons = loadCount > 0;
          const barMaxPx = dense ? 96 : 112;
          const barHeight = hasLessons
            ? Math.max(20, Math.round((loadCount / maxLessons) * barMaxPx))
            : 4;
          const wdDate = new Date(`${d.date}T12:00:00`);
          const weekdayLabel = Number.isFinite(wdDate.getTime()) ? t(`wd_s${wdDate.getDay()}`) : "";

          return (
            <button
              key={d.date}
              onClick={() => setActive(on ? null : d.date)}
              aria-pressed={on}
              aria-label={`${weekdayLabel ? `${weekdayLabel} ` : ""}${d.date} · ${loadCount} · ${d.attendance}%`}
              className={`flex h-full cursor-pointer flex-col items-center justify-end rounded-lg py-1 transition-colors hover:bg-accent/10 ${
                dense ? "min-w-[14px] flex-1 gap-0.5 px-0" : "flex-1 gap-1 px-1"
              }`}
            >
              {!dense ? (
                <span className="text-[10px] font-semibold tabular-nums">
                  {d.income.toLocaleString(locale)}
                </span>
              ) : null}
              {hasLessons ? (
                <div
                  data-testid={`analytics-bar-${d.date}`}
                  data-load={loadCount}
                  data-attendance={d.attendance}
                  className={`relative w-full flex-none overflow-hidden rounded-t-md transition-all ${
                    on ? "bg-accent/35 ring-2 ring-accent/70" : "bg-accent/25"
                  }`}
                  style={{ height: `${barHeight}px` }}
                >
                  <div
                    className={`absolute inset-x-0 bottom-0 transition-all ${
                      on ? "bg-accent" : "bg-accent/85"
                    }`}
                    style={{ height: `${d.attendance}%` }}
                  />
                </div>
              ) : (
                <div
                  data-testid={`analytics-bar-${d.date}`}
                  data-load={0}
                  data-attendance={0}
                  className={`w-full min-h-1 flex-none rounded-t-md transition-all ${
                    on ? "bg-accent/50" : "bg-border/60"
                  }`}
                  style={{ height: "4px" }}
                />
              )}
              {!dense ? (
                <span className="text-[10px] tabular-nums text-muted-foreground">
                  {d.attendance}%
                </span>
              ) : null}
              {!dense && weekdayLabel ? (
                <span
                  className={`flex flex-col items-center leading-tight tabular-nums ${
                    on ? "font-bold text-accent" : "text-muted-foreground"
                  }`}
                >
                  <span className="text-[10px] font-semibold">{weekdayLabel}</span>
                  <span className="text-[10px] opacity-80">{d.label}</span>
                </span>
              ) : (
                <span
                  className={`tabular-nums ${dense ? "text-[8px]" : "text-[11px]"} ${
                    on ? "font-bold text-accent" : "text-muted-foreground"
                  }`}
                >
                  {d.label}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {point ? (
        <div className="mt-5 rounded-xl border border-border/60 bg-background/40 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="font-display text-sm font-bold">
              {formatIsoToDisplay(point.date)} · {t("an_detail")}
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
                        <span className="tabular-nums">
                          {formatTimeInterval(e.time, e.durationMin)}
                        </span>
                        {e.level ? ` · ${t("level")} ${e.level}` : ""}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {point.date <= todayKey ? (
                        <button
                          type="button"
                          onClick={() => onToggleLesson(e.id, point.date, !e.attended)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors ${
                            e.attended
                              ? "bg-accent/15 text-accent"
                              : "border border-accent/40 bg-accent/10 text-foreground hover:bg-accent hover:text-accent-foreground"
                          }`}
                        >
                          {e.attended ? (
                            <>
                              <Check className="size-3" /> {t("an_attended")}
                            </>
                          ) : (
                            t("mark")
                          )}
                        </button>
                      ) : (
                        <span
                          className={`text-xs font-semibold ${
                            e.attended ? "text-accent" : "text-muted-foreground"
                          }`}
                        >
                          {e.attended ? t("an_attended") : t("pending")}
                        </span>
                      )}
                      <span className="text-sm font-semibold tabular-nums">{fmt(e.amount)}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 text-sm font-bold">
                <span>{t("an_sum")}</span>
                <span className="tabular-nums">{fmt(point.income)}</span>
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
  const {
    activeStudents: students,
    now,
    lessons,
    todayExceptions,
    income,
    counts,
    updateStudent,
    setLessonCompletedForDate,
    cancelLessonForDate,
    rescheduleLessonForDate,
    restoreLessonForDate,
  } = useTutorData();
  const { isPro, capabilities } = useSubscription();

  const [range, setRange] = useState<"week" | "month">("week");
  const [offset, setOffset] = useState(0);

  const [hwStudent, setHwStudent] = useState<Student | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<ScheduledStudent | null>(null);

  const todayKey = iso(now);

  const cur = CURRENCY_SYMBOL[settings.currency];
  const pad = settings.compact ? "py-2.5" : "py-4";
  const locale = LOCALES[settings.language];

  // Автоотметка проведённых уроков (Premium+)
  useEffect(() => {
    if (!capabilities.autoCompleteLessons || !settings.autoDone) return;
    const run = () => {
      lessons.forEach((l) => {
        if (!l.done && lessonTimePassed(l.time)) updateStudent(l.id, { done: true });
      });
    };
    run();
    const id = window.setInterval(run, 60_000);
    return () => window.clearInterval(id);
  }, [capabilities.autoCompleteLessons, settings.autoDone, lessons, updateStudent]);

  const { points, periodLabel } = useMemo(() => {
    if (range === "week") {
      const from = addDays(startOfWeek(now, settings.weekStart), offset * 7);
      const to = addDays(from, 6);
      const month = to.toLocaleDateString(locale, { month: "long" });
      return {
        points: buildPoints(
          students,
          from,
          to,
          new Set(students.filter((s) => s.done).map((s) => s.id)),
          now,
        ),
        periodLabel: `${from.getDate()}–${to.getDate()} ${month} ${to.getFullYear()}`,
      };
    }
    const from = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const to = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
    const month = from.toLocaleDateString(locale, { month: "long" });
    return {
      points: buildPoints(
        students,
        from,
        to,
        new Set(students.filter((s) => s.done).map((s) => s.id)),
        now,
      ),
      periodLabel: `1–${to.getDate()} ${month} ${from.getFullYear()}`,
    };
  }, [students, now, range, offset, settings.weekStart, locale]);

  const stats = [
    { label: t("stat_today"), value: income.day, hint: counts.day },
    { label: t("stat_week"), value: income.week, hint: counts.week },
    { label: t("stat_month"), value: income.month, hint: counts.month },
  ];

  const statsClass =
    settings.cardLayout === "list"
      ? "mt-5 grid gap-3 sm:mt-6 sm:gap-4"
      : settings.cardLayout === "compact"
        ? "mt-5 grid grid-cols-3 gap-2 sm:mt-6"
        : "mt-5 grid grid-cols-3 gap-2 sm:mt-6 sm:gap-4";
  const cardPad =
    settings.cardLayout === "compact"
      ? "p-3 sm:p-4"
      : settings.cardLayout === "list"
        ? "p-4 sm:p-6"
        : "p-3 sm:p-6";
  const valueSize =
    settings.cardLayout === "compact"
      ? "text-base sm:text-xl"
      : settings.cardLayout === "list"
        ? "text-2xl sm:text-3xl"
        : "text-base sm:text-3xl";

  const doneCount = lessons.filter((l) => l.done).length;

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <SEO
        title={ROUTE_SEO.dashboard[settings.language].title}
        description={ROUTE_SEO.dashboard[settings.language].description}
        path="/dashboard"
        noIndex
      />
      <main className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-12">
        <SubscriptionNoticeBanner />

        <div>
          <h1 className="animate-rise font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
            {t("dashboard_title")}
          </h1>
          <p className="animate-rise mt-1.5 text-sm text-muted-foreground sm:mt-2">
            <span className="tabular-nums">{lessons.length}</span> ·{" "}
            {t("lessons_title").toLowerCase()} · <span className="tabular-nums">{doneCount}</span>{" "}
            {t("done").toLowerCase()}
          </p>
        </div>

        <section className={statsClass}>
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`animate-rise min-w-0 rounded-2xl bg-surface ${cardPad} ring-1 ring-border`}
              style={{ animationDelay: `${0.04 * (i + 1)}s` }}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground sm:gap-2 sm:text-[11px]">
                <TrendingUp className="size-3 shrink-0 text-accent sm:size-3.5" />
                <span className="line-clamp-2 leading-tight sm:truncate">{s.label}</span>
              </div>
              <div className={`mt-1.5 font-display font-bold tabular-nums sm:mt-3 ${valueSize}`}>
                {s.value.toLocaleString(locale)} {cur}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-muted-foreground sm:mt-1 sm:text-xs">
                <span className="tabular-nums">{s.hint}</span> · {t("lessons_title").toLowerCase()}
              </div>
            </div>
          ))}
        </section>

        <section
          className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8"
          style={{ animationDelay: "0.14s" }}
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
            <Analytics
              data={points}
              cur={cur}
              t={t}
              dense={range === "month"}
              todayKey={todayKey}
              onToggleLesson={setLessonCompletedForDate}
            />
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
          className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8"
          style={{ animationDelay: "0.18s" }}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                <CalendarClock className="size-4 text-accent" />
              </div>
              <h2 className="font-display text-lg font-bold">{t("lessons_title")}</h2>
            </div>
            {capabilities.autoCompleteLessons ? (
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
            ) : (
              <Link
                to="/premium"
                title={t("prem_lock_auto_done")}
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
              >
                <Lock className="size-3.5 text-accent" />
                <span>{t("auto_done")}</span>
                <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                  Premium
                </span>
              </Link>
            )}
          </div>

          {lessons.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border/80 px-4 py-5 text-sm text-muted-foreground">
              {t("lesson_no_today")}
            </p>
          ) : (
            <ul className="divide-y divide-border/60">
              {lessons.map((l) => (
                <li
                  key={l.id}
                  className={`flex flex-col gap-3 sm:grid sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-4 ${pad} first:pt-0 last:pb-0`}
                >
                  <div className="flex min-w-0 items-start gap-3 sm:contents">
                    <span className="shrink-0 pt-0.5 font-display text-sm font-bold tabular-nums text-accent sm:pt-0">
                      {formatTimeInterval(l.time, l.durationMin)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{l.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {l.level ? `${t("level")} ${l.level} · ` : ""}
                        <span className="tabular-nums">
                          {l.price.toLocaleString(locale)} {cur}
                        </span>
                        {l.rescheduledFrom ? (
                          <span className="text-accent">
                            {" "}
                            ·{" "}
                            {t("lesson_rescheduled_from").replace(
                              "{date}",
                              formatIsoToDisplay(l.rescheduledFrom),
                            )}
                          </span>
                        ) : null}
                      </span>
                      {l.homework ? (
                        <span className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                          <BookOpen className="size-3 shrink-0 text-accent/80" />
                          <span className="truncate">{l.homework}</span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHwStudent(l)}
                      aria-label={`${t("lesson_hw_quick")}: ${l.name}`}
                      title={t("lesson_hw_quick")}
                      className="inline-flex min-h-10 items-center justify-center gap-1 rounded-full border border-border px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground sm:min-h-8"
                    >
                      <BookOpen className="size-3.5" />
                      <span className="hidden md:inline">{t("lesson_hw_quick")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(l)}
                      aria-label={`${t("lesson_reschedule")}: ${l.name}`}
                      title={t("lesson_reschedule")}
                      className="inline-flex min-h-10 items-center justify-center gap-1 rounded-full border border-border px-2.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground sm:min-h-8"
                    >
                      <CalendarDays className="size-3.5" />
                      <span className="hidden md:inline">{t("lesson_reschedule")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        cancelLessonForDate(l.id, todayKey);
                        toast.success(t("lesson_cancelled_toast"));
                      }}
                      aria-label={`${t("lesson_cancel")}: ${l.name}`}
                      title={t("lesson_cancel")}
                      className="inline-flex min-h-10 items-center justify-center rounded-full border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive sm:min-h-8"
                    >
                      <X className="size-3.5" />
                    </button>

                    {l.done ? (
                      <button
                        type="button"
                        onClick={() => updateStudent(l.id, { done: false })}
                        className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full bg-accent/10 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-accent sm:min-h-8 sm:py-1"
                      >
                        <Check className="size-3" /> {t("done")}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateStudent(l.id, { done: true })}
                        className="min-h-10 shrink-0 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors hover:bg-accent hover:text-accent-foreground sm:min-h-8 sm:py-1"
                      >
                        {t("mark")}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {todayExceptions.length > 0 ? (
            <div className="mt-5 border-t border-border/60 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("lesson_exceptions_title")}
              </h3>
              <ul className="mt-2.5 divide-y divide-border/40">
                {todayExceptions.map((ex) => (
                  <li
                    key={`${ex.student.id}-${ex.type}`}
                    className="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-baseline gap-3">
                      <span className="shrink-0 font-display text-xs font-semibold tabular-nums text-muted-foreground line-through">
                        {ex.origTime}
                      </span>
                      <div className="min-w-0">
                        <span className="block truncate text-sm font-medium text-muted-foreground">
                          {ex.student.name}
                        </span>
                        <span
                          className={`block truncate text-xs ${
                            ex.type === "cancelled" ? "text-destructive" : "text-muted-foreground"
                          }`}
                        >
                          {ex.type === "cancelled"
                            ? t("lesson_cancelled_tag")
                            : t("lesson_moved_to")
                                .replace("{date}", formatIsoToDisplay(ex.toDate))
                                .replace("{time}", ex.toTime || ex.origTime)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        restoreLessonForDate(ex.student.id, todayKey);
                        toast.success(t("lesson_restored_toast"));
                      }}
                      className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-1 text-xs font-semibold whitespace-nowrap text-foreground transition-colors hover:border-accent/60 hover:text-accent"
                    >
                      <RotateCcw className="size-3" />
                      <span>{t("lesson_restore")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </main>

      <QuickHomeworkDialog
        student={hwStudent}
        onOpenChange={(open) => !open && setHwStudent(null)}
        onSave={(id, homework, submitted) => {
          updateStudent(id, {
            homework,
            homeworkDate: homework ? todayKey : hwStudent?.homeworkDate,
            submitted,
          });
          toast.success(t("qa_hw_saved"));
        }}
      />

      <RescheduleLessonDialog
        lesson={rescheduleTarget}
        students={students}
        now={now}
        canCheckConflicts={capabilities.conflictDetection}
        onOpenChange={(open) => !open && setRescheduleTarget(null)}
        onReschedule={(id, toDate, toTime) => {
          rescheduleLessonForDate(id, todayKey, toDate, toTime);
          toast.success(
            t("lesson_rescheduled_toast").replace("{date}", formatIsoToDisplay(toDate)),
          );
        }}
      />
    </div>
  );
}
