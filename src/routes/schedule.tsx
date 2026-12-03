import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, CalendarRange, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { useMemo, useState } from "react";

import { HourlyWorkloadChart } from "@/components/HourlyWorkloadChart";
import { SEO } from "@/components/SEO";
import { formatIsoToDisplay } from "@/components/ui/date-picker";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { formatTimeInterval } from "@/lib/lesson-time";
import { ROUTE_SEO } from "@/lib/seo";
import { useSubscription } from "@/lib/subscription";
import { eachDay, lessonsOnDate, money, sumMoney, useTutorData } from "@/lib/tutor-data";

export const Route = createFileRoute("/schedule")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Расписание уроков — Digital Tutor" },
      {
        name: "description",
        content:
          "Расписание репетитора по дням недели за любую неделю или месяц — прошлые и будущие периоды.",
      },
      { property: "og:title", content: "Расписание уроков — Digital Tutor" },
      { property: "og:description", content: "Уроки по дням недели с временем и ценой." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SchedulePage,
});

type RangeKey = "week" | "month";

const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
const weeksInMonth = (y: number, m: number) => Math.ceil(daysInMonth(y, m) / 7);

function SchedulePage() {
  const { t, settings } = useSettings();
  const { activeStudents: students } = useTutorData();
  const { isPro } = useSubscription();
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const order = settings.weekStart === "sun" ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 0];

  const [open, setOpen] = useState<number | null>(order[0] ?? 1);
  const [range, setRange] = useState<RangeKey>("week");
  /** сдвиг месяца от текущего */
  const [monthOffset, setMonthOffset] = useState(0);
  /** индекс недели внутри выбранного месяца */
  const [weekIdx, setWeekIdx] = useState(() => Math.floor((new Date().getDate() - 1) / 7));

  const base = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  }, [monthOffset]);

  const { from, to, label } = useMemo(() => {
    const y = base.getFullYear();
    const m = base.getMonth();
    const last = daysInMonth(y, m);
    if (range === "month") {
      return {
        from: new Date(y, m, 1),
        to: new Date(y, m, last),
        label: base.toLocaleDateString(locale, { month: "long", year: "numeric" }),
      };
    }
    const idx = Math.min(weekIdx, weeksInMonth(y, m) - 1);
    const startDay = 1 + idx * 7;
    const endDay = Math.min(startDay + 6, last);
    const f = new Date(y, m, startDay);
    const tt = new Date(y, m, endDay);
    return {
      from: f,
      to: tt,
      label: `${startDay}–${endDay} ${base.toLocaleDateString(locale, {
        month: "long",
        year: "numeric",
      })}`,
    };
  }, [base, range, weekIdx, locale]);

  const step = (dir: 1 | -1) => {
    if (range === "month") {
      setMonthOffset((o) => o + dir);
      setWeekIdx(0);
      return;
    }
    const y = base.getFullYear();
    const m = base.getMonth();
    const total = weeksInMonth(y, m);
    const next = Math.min(weekIdx, total - 1) + dir;
    if (next < 0) {
      setMonthOffset((o) => o - 1);
      setWeekIdx(weeksInMonth(y, m - 1) - 1);
    } else if (next >= total) {
      setMonthOffset((o) => o + 1);
      setWeekIdx(0);
    } else {
      setWeekIdx(next);
    }
  };

  const goToday = () => {
    const now = new Date();
    setMonthOffset(0);
    setWeekIdx(Math.floor((now.getDate() - 1) / 7));
  };

  const days = useMemo(() => eachDay(from, to), [from, to]);

  const lessonsCount = (d: number) =>
    days
      .filter((x) => x.getDay() === d)
      .reduce((sum, x) => sum + lessonsOnDate(students, x).length, 0);
  const incomeOf = (d: number) =>
    sumMoney(
      days
        .filter((x) => x.getDay() === d)
        .flatMap((x) => lessonsOnDate(students, x).map((s) => s.price)),
    );

  const activeList = useMemo(() => {
    if (open == null) return [];
    const grouped = new Map<
      string,
      {
        key: string;
        name: string;
        time: string;
        durationMin?: number;
        level: string;
        homework: string;
        price: number;
        count: number;
        rescheduledFrom?: string;
      }
    >();
    for (const dayDate of days) {
      if (dayDate.getDay() !== open) continue;
      for (const l of lessonsOnDate(students, dayDate)) {
        const entryKey = `${l.id}::${l.time}::${l.durationMin ?? 60}::${l.rescheduledFrom ?? ""}`;
        const existing = grouped.get(entryKey);
        if (existing) {
          existing.count += 1;
        } else {
          grouped.set(entryKey, {
            key: entryKey,
            name: l.name,
            time: l.time,
            durationMin: l.durationMin,
            level: l.level,
            homework: l.homework,
            price: l.price,
            count: 1,
            rescheduledFrom: l.rescheduledFrom,
          });
        }
      }
    }
    return [...grouped.values()].sort((a, b) => a.time.localeCompare(b.time));
  }, [days, open, students]);

  const dayTotal = open == null ? 0 : incomeOf(open);
  const periodTotal = sumMoney(order.map(incomeOf));
  const fmt = (n: number) => `${n.toLocaleString(locale)} ${cur}`;

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <SEO
        title={ROUTE_SEO.schedule[settings.language].title}
        description={ROUTE_SEO.schedule[settings.language].description}
        path="/schedule"
        noIndex
      />
      <main className="mx-auto max-w-4xl px-3.5 py-6 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
          {t("schedule_title")}
        </h1>
        <p className="animate-rise mt-1.5 text-sm text-muted-foreground sm:mt-2">
          {t("schedule_sub")}
        </p>

        <section
          className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-8 sm:p-8"
          style={{ animationDelay: "0.1s" }}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-5">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                <CalendarRange className="size-4 text-accent" />
              </div>
              <h2 className="font-display text-lg font-bold">{t("schedule_title")}</h2>
            </div>
            <div className="flex rounded-full bg-background/60 p-1 ring-1 ring-border">
              {(["week", "month"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    range === r
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {t(`range_${r}`)}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4 flex items-center justify-between gap-2 rounded-full bg-background/60 p-1 ring-1 ring-border sm:mb-5">
            <button
              onClick={() => step(-1)}
              aria-label={t("period_prev")}
              className="rounded-full p-2 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={goToday}
              className="truncate px-2 text-sm font-semibold capitalize"
              title={t("period_today")}
            >
              {label}
            </button>
            <button
              onClick={() => step(1)}
              aria-label={t("period_next")}
              className="rounded-full p-2 text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          {/* Mobile compact 7-day horizontal strip */}
          <div className="grid grid-cols-7 gap-1 sm:hidden">
            {order.map((d) => {
              const on = open === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setOpen(on ? null : d)}
                  className={`flex min-h-[54px] flex-col items-center justify-center rounded-xl border py-1.5 transition-colors ${
                    on
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border/70 bg-background/40 text-foreground hover:border-accent/40"
                  }`}
                >
                  <span
                    className={`text-[10px] font-semibold ${on ? "text-accent-foreground/85" : "text-muted-foreground"}`}
                  >
                    {t(`wd_s${d}`)}
                  </span>
                  <span className="mt-0.5 font-display text-base font-bold tabular-nums">
                    {lessonsCount(d)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Tablet & Desktop 7-day cards (preserved) */}
          <div className="hidden gap-2 sm:grid sm:grid-cols-4 lg:grid-cols-7">
            {order.map((d) => {
              const on = open === d;
              return (
                <button
                  key={d}
                  onClick={() => setOpen(on ? null : d)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    on ? "border-accent bg-accent/10" : "border-border/60 hover:border-accent/40"
                  }`}
                >
                  <div className="text-xs font-semibold text-muted-foreground">{t(`wd_s${d}`)}</div>
                  <div className="mt-1 font-display text-2xl font-bold">{lessonsCount(d)}</div>
                  <div className="text-[11px] text-muted-foreground">{t("schedule_lessons")}</div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-border/60 px-4 py-3 text-sm font-bold">
            <span>{t("schedule_period_total")}</span>
            <span>{fmt(periodTotal)}</span>
          </div>

          {open != null ? (
            <div className="mt-4 rounded-xl border border-border/60 bg-background/40 p-4 sm:mt-6">
              <div className="mb-3 font-display text-sm font-bold">{t(`wd_${open}`)}</div>
              {activeList.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("schedule_empty")}</p>
              ) : (
                <>
                  <ul className="divide-y divide-border/60">
                    {activeList.map((s) => (
                      <li
                        key={s.key}
                        className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 ${
                          settings.compact ? "py-2" : "py-3"
                        } first:pt-0 last:pb-0`}
                      >
                        <span className="shrink-0 font-display text-sm font-bold tabular-nums text-accent">
                          {formatTimeInterval(s.time, s.durationMin)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">
                            {s.name}
                            {s.count > 1 ? (
                              <span className="ml-2 text-xs font-normal tabular-nums text-muted-foreground">
                                ×{s.count}
                              </span>
                            ) : null}
                          </span>
                          {s.rescheduledFrom ? (
                            <span className="block truncate text-xs text-muted-foreground">
                              {t("lesson_rescheduled_from").replace(
                                "{date}",
                                formatIsoToDisplay(s.rescheduledFrom),
                              )}
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 text-sm font-semibold tabular-nums">
                          {fmt(money(s.price) * s.count)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 text-sm font-bold">
                    <span>{t("schedule_total")}</span>
                    <span>{fmt(dayTotal)}</span>
                  </div>
                </>
              )}
            </div>
          ) : null}
        </section>

        <section
          className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8"
          style={{ animationDelay: "0.18s" }}
        >
          {isPro ? (
            <HourlyWorkloadChart students={students} from={from} to={to} cur={cur} />
          ) : (
            <div data-testid="workload-pro-locked">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/15">
                    <CalendarClock className="size-4 text-accent" />
                  </div>
                  <h2 className="font-display text-lg font-bold sm:text-xl">{t("wl_title")}</h2>
                </div>
                <span className="rounded bg-accent/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                  Pro
                </span>
              </div>
              <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border p-6">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Lock className="size-4 shrink-0 text-accent" />
                  <span>{t("wl_pro_locked")}</span>
                </p>
                <Link
                  to="/premium"
                  className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
                >
                  {t("pay_pro_cta")}
                </Link>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
