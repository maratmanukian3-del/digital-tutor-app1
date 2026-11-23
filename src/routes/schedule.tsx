import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarRange,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
} from "lucide-react";
import { useMemo, useState } from "react";

import { LessonRow } from "@/components/LessonRow";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { datedName, downloadFile } from "@/lib/export";
import { buildICS } from "@/lib/ics";
import {
  eachDay,
  iso,
  lessonsForDate,
  money,
  sumMoney,
  useTutorData,
  type Slot,
} from "@/lib/tutor-data";

export const Route = createFileRoute("/schedule")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Расписание уроков — Digital Tutor" },
      {
        name: "description",
        content:
          "Расписание репетитора по дням недели за любую неделю или месяц — с переносами, отменами и выгрузкой в календарь.",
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
      label: `${startDay}–${tt.toLocaleDateString(locale, {
        day: "numeric",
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

  const slots = useMemo(
    () => eachDay(from, to).flatMap((day) => lessonsForDate(students, day)),
    [from, to, students],
  );

  const weekdayOf = (slot: Slot) => new Date(`${slot.date}T12:00:00`).getDay();
  const lessonsCount = (d: number) =>
    slots.filter((slot) => weekdayOf(slot) === d && slot.status !== "canceled").length;
  const incomeOf = (d: number) =>
    sumMoney(
      slots
        .filter(
          (slot) => weekdayOf(slot) === d && slot.status !== "canceled" && slot.status !== "absent",
        )
        .map((slot) => money(slot.student.price)),
    );

  const daySlots = useMemo(
    () =>
      open == null
        ? []
        : slots
            .filter((slot) => weekdayOf(slot) === open)
            .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, slots],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const slot of daySlots) {
      const list = map.get(slot.date) ?? [];
      list.push(slot);
      map.set(slot.date, list);
    }
    return [...map.entries()];
  }, [daySlots]);

  const dayTotal = open == null ? 0 : incomeOf(open);
  const periodTotal = sumMoney(order.map(incomeOf));
  const fmt = (n: number) => `${n.toLocaleString(locale)} ${cur}`;

  const exportICS = () => {
    downloadFile(datedName("digital-tutor", "ics"), buildICS(slots), "text/calendar;charset=utf-8");
  };

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t("schedule_title")}
            </h1>
            <p className="animate-rise mt-2 text-sm text-muted-foreground">{t("schedule_sub")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportICS}
              className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
            >
              <Download className="size-3.5" />
              .ics
            </button>
            <a
              href="/report"
              className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
            >
              <FileText className="size-3.5" />
              {t("feat_report")}
            </a>
          </div>
        </div>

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

          <div className="mb-5 flex items-center justify-between gap-2 rounded-full bg-background/60 p-1 ring-1 ring-border">
            <button
              onClick={() => step(-1)}
              aria-label={t("period_prev")}
              className="rounded-full p-2 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={goToday}
              className="truncate px-2 text-sm font-semibold first-letter:uppercase"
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
              <div className="mb-3 flex items-center justify-between gap-3">
                <div className="font-display text-sm font-bold">{t(`wd_${open}`)}</div>
                <span className="text-xs font-semibold text-accent">{fmt(dayTotal)}</span>
              </div>
              {grouped.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("schedule_empty")}</p>
              ) : (
                <div className="space-y-4">
                  {grouped.map(([date, list]) => (
                    <div key={date}>
                      <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        <CalendarDays className="size-3" />
                        {new Date(`${date}T12:00:00`).toLocaleDateString(locale, {
                          day: "numeric",
                          month: "long",
                          weekday: "short",
                        })}
                        {date === iso(new Date()) ? (
                          <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] text-accent">
                            {t("period_today")}
                          </span>
                        ) : null}
                      </div>
                      <ul className="divide-y divide-border/60">
                        {list.map((slot) => (
                          <LessonRow
                            key={`${slot.student.id}-${slot.date}-${slot.time}`}
                            slot={slot}
                          />
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 text-sm font-bold">
                <span>{t("schedule_total")}</span>
                <span>{fmt(dayTotal)}</span>
              </div>
            </div>
          ) : null}
        </section>
      </main>
    </div>
  );
}
