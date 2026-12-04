import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Lock,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { SEO } from "@/components/SEO";
import { formatIsoToDisplay } from "@/components/ui/date-picker";
import { useAuth } from "@/lib/auth";
import { useSettings } from "@/lib/app-settings";
import { buildGoogleCalendarUrl, buildIcsCalendar, downloadIcsFile } from "@/lib/calendar-export";
import { calendarLabels } from "@/lib/calendar-labels";
import { formatTimeInterval } from "@/lib/lesson-time";
import { ROUTE_SEO } from "@/lib/seo";
import { useSubscription } from "@/lib/subscription";
import {
  CALENDAR_NOTES_UPDATED_EVENT,
  loadCalendarNotes,
  saveCalendarNote,
  syncCalendarNotesFromCloud,
} from "@/lib/calendar-notes";
import { lessonsOnDate, todayLessonExceptions, useTutorData } from "@/lib/tutor-data";

export const Route = createFileRoute("/calendar")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Календарь заметок репетитора — Digital Tutor" },
      {
        name: "description",
        content: "Календарь на год: заметки к любому дню, планы уроков и напоминания репетитора.",
      },
      { property: "og:title", content: "Календарь заметок — Digital Tutor" },
      { property: "og:description", content: "Заметки на каждый день учебного года." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CalendarPage,
});

const key = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function CalendarPage() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const { t, settings } = useSettings();
  const { activeStudents } = useTutorData();
  const { capabilities } = useSubscription();
  const lang = settings.language;
  const labels = useMemo(() => calendarLabels(lang), [lang]);
  const today = new Date();

  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState(
    key(today.getFullYear(), today.getMonth(), today.getDate()),
  );
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");

  useEffect(() => {
    let active = true;
    const syncLocal = () => setNotes(loadCalendarNotes(userId));
    syncLocal();
    if (userId) {
      void syncCalendarNotesFromCloud(userId).then((remoteNotes) => {
        if (active) setNotes(remoteNotes);
      });
    }
    window.addEventListener(CALENDAR_NOTES_UPDATED_EVENT, syncLocal);
    window.addEventListener("storage", syncLocal);
    return () => {
      active = false;
      window.removeEventListener(CALENDAR_NOTES_UPDATED_EVENT, syncLocal);
      window.removeEventListener("storage", syncLocal);
    };
  }, [userId]);

  useEffect(() => {
    setDraft(notes[selected] ?? "");
  }, [selected, notes]);

  const save = (text: string) => {
    setNotes(saveCalendarNote(selected, text, userId));
  };

  const jumpToIso = (isoDate: string) => {
    const parsed = new Date(`${isoDate}T12:00:00`);
    if (Number.isFinite(parsed.getTime())) {
      setYear(parsed.getFullYear());
      setMonth(parsed.getMonth());
    }
    setSelected(isoDate);
  };

  const { rescheduledTargetDates, rescheduledEntries } = useMemo(() => {
    const dates = new Set<string>();
    const list: {
      id: string;
      studentName: string;
      level: string;
      fromDate: string;
      toDate: string;
      toTime: string;
      durationMin?: number;
    }[] = [];

    for (const s of activeStudents) {
      for (const [fromDate, target] of Object.entries(s.rescheduledLessons ?? {})) {
        if (!target?.toDate) continue;
        dates.add(target.toDate);
        list.push({
          id: `${s.id}-${fromDate}-${target.toDate}`,
          studentName: s.name,
          level: s.level,
          fromDate,
          toDate: target.toDate,
          toTime: target.toTime || s.time,
          durationMin: s.durationMin,
        });
      }
    }

    list.sort((a, b) => a.toDate.localeCompare(b.toDate) || a.toTime.localeCompare(b.toTime));
    return { rescheduledTargetDates: dates, rescheduledEntries: list };
  }, [activeStudents]);

  const { dayLessons, dayExceptions } = useMemo(() => {
    const d = new Date(`${selected}T12:00:00`);
    if (!Number.isFinite(d.getTime())) {
      return { dayLessons: [], dayExceptions: [] };
    }
    return {
      dayLessons: lessonsOnDate(activeStudents, d),
      dayExceptions: todayLessonExceptions(activeStudents, d),
    };
  }, [activeStudents, selected]);

  const weekStartsMon = settings.weekStart === "mon";
  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const shift = weekStartsMon ? (first.getDay() + 6) % 7 : first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return [
      ...Array.from({ length: shift }, () => null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
  }, [year, month, weekStartsMon]);

  const weekdays = weekStartsMon
    ? labels.weekdays
    : [labels.weekdays[6], ...labels.weekdays.slice(0, 6)];

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const yearNotes = Object.keys(notes).filter((k) => k.startsWith(`${year}-`)).length;

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <SEO
        title={ROUTE_SEO.calendar[settings.language].title}
        description={ROUTE_SEO.calendar[settings.language].description}
        path="/calendar"
        noIndex
      />
      <main className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
          {t("calendar_title")}
        </h1>
        <p className="animate-rise mt-1.5 text-sm text-muted-foreground sm:mt-2">
          {t("calendar_sub")} · {year}: {yearNotes}
        </p>

        <div className="mt-5 grid gap-5 sm:mt-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section className="animate-rise rounded-2xl bg-surface p-4 ring-1 ring-border sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <button
                onClick={() => shiftMonth(-1)}
                aria-label={t("period_prev")}
                className="rounded-full border border-border p-2 transition-colors hover:bg-accent/10"
              >
                <ChevronLeft className="size-4" />
              </button>
              <div className="text-center">
                <div className="font-display text-lg font-bold capitalize">
                  {labels.months[month]}
                </div>
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <button onClick={() => setYear(year - 1)} className="hover:text-foreground">
                    ‹
                  </button>
                  {year}
                  <button onClick={() => setYear(year + 1)} className="hover:text-foreground">
                    ›
                  </button>
                </div>
              </div>
              <button
                onClick={() => shiftMonth(1)}
                aria-label={t("period_next")}
                className="rounded-full border border-border p-2 transition-colors hover:bg-accent/10"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {weekdays.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((day, i) => {
                if (!day) return <div key={`e${i}`} />;
                const k = key(year, month, day);
                const isToday = k === key(today.getFullYear(), today.getMonth(), today.getDate());
                const isSelected = k === selected;
                const hasNote = Boolean(notes[k]);
                const hasRescheduled = rescheduledTargetDates.has(k);
                return (
                  <button
                    key={k}
                    onClick={() => setSelected(k)}
                    className={`relative aspect-square rounded-lg text-sm font-semibold transition-colors ${
                      isSelected
                        ? "bg-accent text-accent-foreground"
                        : isToday
                          ? "bg-accent/15 text-accent"
                          : hasRescheduled
                            ? "ring-1 ring-amber-400/40 hover:bg-accent/10"
                            : "hover:bg-accent/10"
                    }`}
                  >
                    {day}
                    {hasNote || hasRescheduled ? (
                      <span className="absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
                        {hasNote ? (
                          <span
                            className={`size-1.5 rounded-full ${
                              isSelected ? "bg-accent-foreground" : "bg-accent"
                            }`}
                          />
                        ) : null}
                        {hasRescheduled ? (
                          <span
                            className={`size-1.5 rounded-full ${
                              isSelected ? "bg-accent-foreground" : "bg-amber-400"
                            }`}
                          />
                        ) : null}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>

          <section
            className="animate-rise rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6"
            style={{ animationDelay: "0.1s" }}
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                <CalendarDays className="size-4 text-accent" />
              </div>
              <h2 className="font-display text-lg font-bold">{formatIsoToDisplay(selected)}</h2>
            </div>

            <div className="mb-5 rounded-xl border border-border/60 bg-background/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("cal_day_lessons")}
                  </h3>
                  <span className="text-xs font-semibold tabular-nums text-accent">
                    {dayLessons.length}
                  </span>
                </div>
                {capabilities.calendarExport ? (
                  <button
                    type="button"
                    disabled={activeStudents.length === 0}
                    onClick={() => {
                      const monthFrom = new Date(year, month, 1);
                      const monthTo = new Date(year, month + 1, 0);
                      const ics = buildIcsCalendar(activeStudents, monthFrom, monthTo, {
                        calendarName: "Digital Tutor",
                      });
                      const fileSlug = `${year}-${String(month + 1).padStart(2, "0")}`;
                      downloadIcsFile(`digital-tutor-${fileSlug}.ics`, ics);
                      toast.success(t("cal_ics_exported"));
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-foreground transition-colors hover:border-accent/50 hover:text-accent disabled:opacity-40"
                  >
                    <Download className="size-3 text-accent" />
                    <span>{t("cal_export_ics")}</span>
                  </button>
                ) : (
                  <Link
                    to="/premium"
                    title={t("prem_lock_cal")}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                  >
                    <Lock className="size-3 text-accent" />
                    <span>{t("cal_export_ics")}</span>
                    <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-accent">
                      Premium
                    </span>
                  </Link>
                )}
              </div>
              {dayLessons.length === 0 && dayExceptions.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">{t("cal_no_lessons")}</p>
              ) : (
                <ul className="mt-2.5 grid gap-2">
                  {dayLessons.map((l) => (
                    <li
                      key={`${l.id}-${l.time}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/50 bg-surface/60 px-3 py-2 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold tabular-nums text-accent">
                            {formatTimeInterval(l.time, l.durationMin)}
                          </span>
                          <span className="truncate font-semibold">{l.name}</span>
                        </div>
                        {l.level ? (
                          <div className="truncate text-xs text-muted-foreground">{l.level}</div>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {l.rescheduledFrom ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                            <CalendarClock className="size-3" />
                            {t("lesson_rescheduled_from").replace(
                              "{date}",
                              formatIsoToDisplay(l.rescheduledFrom),
                            )}
                          </span>
                        ) : null}
                        {capabilities.calendarExport ? (
                          <a
                            href={buildGoogleCalendarUrl({
                              title: l.level ? `${l.name} (${l.level})` : l.name,
                              dateIso: selected,
                              time: l.time,
                              durationMin: l.durationMin,
                              details: l.homework || undefined,
                            })}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={t("cal_google")}
                            className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
                          >
                            <ExternalLink className="size-3" />
                            <span>{t("cal_google")}</span>
                          </a>
                        ) : null}
                      </div>
                    </li>
                  ))}
                  {dayExceptions.map((ex) => (
                    <li
                      key={`ex-${ex.student.id}-${ex.type}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border/60 px-3 py-2 text-xs text-muted-foreground"
                    >
                      <span>
                        <span className="tabular-nums">{ex.origTime}</span> · {ex.student.name}
                      </span>
                      {ex.type === "moved" && ex.toDate ? (
                        <button
                          type="button"
                          onClick={() => jumpToIso(ex.toDate!)}
                          className="font-semibold text-accent hover:underline"
                        >
                          {t("lesson_moved_to")
                            .replace("{date}", formatIsoToDisplay(ex.toDate))
                            .replace("{time}", ex.toTime || ex.origTime)}
                        </button>
                      ) : (
                        <span className="font-semibold text-destructive">
                          {t("lesson_cancelled_tag")}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={5}
              placeholder={t("calendar_placeholder")}
              className="w-full resize-none rounded-xl border border-border bg-background/60 p-3 text-sm outline-none focus:border-accent"
            />
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => save(draft)}
                className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                {t("save")}
              </button>
              {notes[selected] ? (
                <button
                  onClick={() => {
                    setDraft("");
                    save("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Trash2 className="size-3.5" /> {t("delete")}
                </button>
              ) : null}
            </div>

            {rescheduledEntries.length > 0 ? (
              <>
                <h3 className="mt-6 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("cal_reschedules_list")}
                </h3>
                <ul className="mt-2.5 grid gap-2">
                  {rescheduledEntries.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => jumpToIso(item.toDate)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border/60 px-3 py-2 text-left text-xs transition-colors hover:border-accent/60"
                      >
                        <span className="min-w-0 truncate">
                          <span className="font-semibold text-amber-300 tabular-nums">
                            {formatIsoToDisplay(item.toDate)} ·{" "}
                            {formatTimeInterval(item.toTime, item.durationMin)}
                          </span>{" "}
                          <span className="font-semibold text-foreground">{item.studentName}</span>
                        </span>
                        <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
                          {formatIsoToDisplay(item.fromDate)} → {formatIsoToDisplay(item.toDate)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}

            <h3 className="mt-6 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("calendar_recent")}
            </h3>
            <ul className="mt-3 grid gap-2">
              {Object.entries(notes)
                .sort(([a], [b]) => a.localeCompare(b))
                .slice(0, 6)
                .map(([k, v]) => (
                  <li key={k}>
                    <button
                      onClick={() => jumpToIso(k)}
                      className="w-full rounded-lg border border-border/60 px-3 py-2 text-left text-sm transition-colors hover:border-accent/60"
                    >
                      <span className="mr-2 font-semibold text-accent">
                        {formatIsoToDisplay(k)}
                      </span>
                      <span className="text-muted-foreground">{v.slice(0, 40)}</span>
                    </button>
                  </li>
                ))}
              {Object.keys(notes).length === 0 ? (
                <li className="text-sm text-muted-foreground">{t("calendar_empty")}</li>
              ) : null}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
