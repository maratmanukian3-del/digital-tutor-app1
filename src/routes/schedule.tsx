import { createFileRoute } from "@tanstack/react-router";
import { CalendarRange } from "lucide-react";
import { useState } from "react";

import { AppNav } from "@/components/AppNav";
import { CURRENCY_SYMBOL, useSettings } from "@/lib/app-settings";
import { studentDebt, studentWeekdays, useTutorData } from "@/lib/tutor-data";

export const Route = createFileRoute("/schedule")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Расписание уроков на месяц — TutorFlow" },
      {
        name: "description",
        content: "Расписание репетитора по дням недели: имя ученика, время урока и стоимость.",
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

/** Сколько раз повторяется день недели в выбранном периоде */
const RANGE_WEEKS = { week: 1, month: 4, quarter: 13 } as const;
type RangeKey = keyof typeof RANGE_WEEKS;

function SchedulePage() {
  const { t, settings } = useSettings();
  const { students } = useTutorData();
  const cur = CURRENCY_SYMBOL[settings.currency];
  const order = settings.weekStart === "sun" ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 0];
  const [open, setOpen] = useState<number | null>(order[0] ?? 1);
  const [range, setRange] = useState<RangeKey>("week");
  const mult = RANGE_WEEKS[range];

  const byDay = (d: number) =>
    students
      .filter((s) => studentWeekdays(s).includes(d))
      .sort((a, b) => a.time.localeCompare(b.time));

  const debtTotal = students.reduce((sum, s) => sum + studentDebt(s), 0);
  const active = open == null ? [] : byDay(open);
  const dayTotal = active.reduce((sum, s) => sum + (Number(s.price) || 0), 0) * mult;
  const periodTotal =
    order.reduce(
      (sum, d) => sum + byDay(d).reduce((s2, st) => s2 + (Number(st.price) || 0), 0),
      0,
    ) * mult;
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

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {order.map((d) => {
              const list = byDay(d);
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
                  <div className="mt-1 font-display text-2xl font-bold">{list.length * mult}</div>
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
              {active.length === 0 ? (
                <p className="text-sm text-muted-foreground">{t("schedule_empty")}</p>
              ) : (
                <>
                  <ul className="divide-y divide-border/60">
                    {active.map((s) => (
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
                          {mult > 1 ? (
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              ×{mult}
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 text-sm font-semibold">
                          {fmt((Number(s.price) || 0) * mult)}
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
