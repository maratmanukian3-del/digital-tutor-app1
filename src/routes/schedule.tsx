import { createFileRoute } from "@tanstack/react-router";
import { CalendarRange, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { AppNav } from "@/components/AppNav";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import {
  addDays,
  eachDay,
  lessonsOnDate,
  startOfWeek,
  studentDebt,
  studentWeekdays,
  useTutorData,
} from "@/lib/tutor-data";

export const Route = createFileRoute("/schedule")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Расписание уроков — TutorFlow" },
      {
        name: "description",
        content:
          "Расписание репетитора по дням недели за любую неделю, месяц или квартал — прошлые и будущие периоды.",
      },
      { property: "og:title", content: "Расписание уроков — TutorFlow" },
      { property: "og:description", content: "Уроки по дням недели с временем и ценой." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SchedulePage,
});

type RangeKey = "week" | "month" | "quarter";

function SchedulePage() {
  const { t, settings } = useSettings();
  const { students } = useTutorData();
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const order = settings.weekStart === "sun" ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 0];

  const [open, setOpen] = useState<number | null>(order[0] ?? 1);
  const [range, setRange] = useState<RangeKey>("week");
  const [offset, setOffset] = useState(0);

  const { from, to, label } = useMemo(() => {
    const now = new Date();
    if (range === "week") {
      const f = addDays(startOfWeek(now, settings.weekStart), offset * 7);
      const tt = addDays(f, 6);
      return {
        from: f,
        to: tt,
        label: `${f.toLocaleDateString(locale, { day: "numeric", month: "short" })} – ${tt.toLocaleDateString(
          locale,
          { day: "numeric", month: "short", year: "numeric" },
        )}`,
      };
    }
    if (range === "month") {
      const f = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      const tt = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
      return {
        from: f,
        to: tt,
        label: `${f.toLocaleDateString(locale, { month: "long", year: "numeric" })}`,
      };
    }
    const qStartMonth = Math.floor(now.getMonth() / 3) * 3 + offset * 3;
    const f = new Date(now.getFullYear(), qStartMonth, 1);
    const tt = new Date(now.getFullYear(), qStartMonth + 3, 0);
    return {
      from: f,
      to: tt,
      label: `${f.toLocaleDateString(locale, { month: "short" })} – ${tt.toLocaleDateString(locale, {
        month: "short",
        year: "numeric",
      })}`,
    };
  }, [range, offset, settings.weekStart, locale]);

  const days = useMemo(() => eachDay(from, to), [from, to]);

  /** сколько раз день недели встречается в периоде */
  const occurrences = (d: number) => days.filter((x) => x.getDay() === d).length;

  const lessonsCount = (d: number) =>
    days.filter((x) => x.getDay() === d).reduce((s, x) => s + lessonsOnDate(students, x).length, 0);

  const incomeOf = (d: number) =>
    days
      .filter((x) => x.getDay() === d)
      .reduce(
        (s, x) => s + lessonsOnDate(students, x).reduce((s2, l) => s2 + (Number(l.price) || 0), 0),
        0,
      );

  const activeList =
    open == null
      ? []
      : students
          .filter((s) => studentWeekdays(s).includes(open))
          .sort((a, b) => a.time.localeCompare(b.time));

  const dayTotal = open == null ? 0 : incomeOf(open);
  const periodTotal = order.reduce((s, d) => s + incomeOf(d), 0);
  const debtTotal = students.reduce((sum, s) => sum + studentDebt(s), 0);
  const fmt = (n: number) => `${n.toLocaleString("uk-UA")} ${cur}`;

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <AppNav />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t("schedule_title")}
        </h1>
        <p className="animate-rise mt-2 text-sm text-muted-foreground">{t("schedule_sub")}</p>

        <section
          className="animate-rise mt-8 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.1s" }}
        >
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                <CalendarRange className="size-4 text-accent" />
              </div>
              <h2 className="font-display text-lg font-bold">{t("schedule_title")}</h2>
            </div>
            <div className="flex rounded-full bg-background/60 p-1 ring-1 ring-border">
              {(["week", "month", "quarter"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setRange(r);
                    setOffset(0);
                  }}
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

          <div className="mb-5 flex items-center justify-between gap-2 rounded-full bg-background/60 p-1 ring-1 ring-border">
            <button
              onClick={() => setOffset((o) => o - 1)}
              aria-label={t("period_prev")}
              className="rounded-full p-2 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={() => setOffset(0)}
              className="truncate px-2 text-sm font-semibold capitalize"
              title={t("period_today")}
            >
              {label}
            </button>
            <button
              onClick={() => setOffset((o) => o + 1)}
              aria-label={t("period_next")}
              className="rounded-full p-2 text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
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
            <div className="mt-6 rounded-xl border border-border/60 bg-background/40 p-4">
              <div className="mb-3 font-display text-sm font-bold">{t(`wd_${open}`)}</div>
              {activeList.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("schedule_empty")}</p>
              ) : (
                <>
                  <ul className="divide-y divide-border/60">
                    {activeList.map((s) => {
                      const times = occurrences(open);
                      return (
                        <li
                          key={s.id}
                          className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 ${
                            settings.compact ? "py-2" : "py-3"
                          } first:pt-0 last:pb-0`}
                        >
                          <span className="shrink-0 font-display text-sm font-bold text-accent">
                            {s.time}
                          </span>
                          <span className="truncate text-sm font-semibold">
                            {s.name}
                            {times > 1 ? (
                              <span className="ml-2 text-xs font-normal text-muted-foreground">
                                ×{times}
                              </span>
                            ) : null}
                          </span>
                          <span className="shrink-0 text-sm font-semibold">
                            {fmt((Number(s.price) || 0) * times)}
                          </span>
                        </li>
                      );
                    })}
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
          className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.2s" }}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold">{t("schedule_debt_total")}</span>
            <span
              className={`font-display text-xl font-bold ${debtTotal > 0 ? "text-destructive" : ""}`}
            >
              {fmt(debtTotal)}
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
