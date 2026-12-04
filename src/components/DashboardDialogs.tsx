import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, BookOpen, CalendarDays, Check, Lock } from "lucide-react";

import { DatePickerField } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSettings } from "@/lib/app-settings";
import { findDateConflictsForLesson, formatTimeInterval } from "@/lib/lesson-time";
import { addDays, iso, lessonsOnDate, type ScheduledStudent, type Student } from "@/lib/tutor-data";

export function QuickHomeworkDialog({
  student,
  onOpenChange,
  onSave,
}: {
  student: Student | null;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, homework: string, submitted: boolean) => void;
}) {
  const { t } = useSettings();
  const [homework, setHomework] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (student) {
      setHomework(student.homework ?? "");
      setSubmitted(Boolean(student.submitted));
    }
  }, [student]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!student) return;
    onSave(student.id, homework.trim(), submitted);
    onOpenChange(false);
  };

  return (
    <Dialog open={!!student} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="w-[calc(100vw-1.5rem)] max-w-md rounded-2xl border border-border bg-surface p-5 text-foreground sm:p-6"
      >
        <DialogHeader className="text-left">
          <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold">
            <BookOpen className="size-4 text-accent" />
            <span>{student?.name}</span>
          </DialogTitle>
          {student?.level ? (
            <p className="text-xs text-muted-foreground">
              {t("level")} {student.level}
            </p>
          ) : null}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-3 pt-1">
          <textarea
            value={homework}
            onChange={(e) => setHomework(e.target.value)}
            rows={4}
            autoFocus
            placeholder={t("hw_placeholder")}
            className="w-full resize-none rounded-xl border border-border bg-background/60 p-3 text-sm text-foreground outline-none focus:border-accent"
          />

          <button
            type="button"
            onClick={() => setSubmitted((v) => !v)}
            aria-pressed={submitted}
            className={`inline-flex min-h-10 w-fit items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              submitted
                ? "border-accent bg-accent/15 text-accent"
                : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Check className="size-3.5" />
            <span>{t("hw_submitted")}</span>
          </button>

          <div className="mt-1 flex flex-wrap-reverse justify-end gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="min-h-11 rounded-full border border-border px-4 py-2 text-xs font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground sm:min-h-10"
            >
              {t("mob_close")}
            </button>
            <button
              type="submit"
              className="min-h-11 rounded-full bg-accent px-5 py-2 text-xs font-semibold whitespace-nowrap text-accent-foreground transition-opacity hover:opacity-90 sm:min-h-10"
            >
              {t("save")}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RescheduleLessonDialog({
  lesson,
  students = [],
  now,
  canCheckConflicts = true,
  onOpenChange,
  onReschedule,
}: {
  lesson: ScheduledStudent | null;
  students?: Student[];
  now: Date;
  canCheckConflicts?: boolean;
  onOpenChange: (open: boolean) => void;
  onReschedule: (studentId: string, toDate: string, toTime: string) => void;
}) {
  const { t } = useSettings();
  const [toDate, setToDate] = useState<string | undefined>(() => iso(addDays(now, 1)));
  const [toTime, setToTime] = useState("15:00");

  useEffect(() => {
    if (lesson) {
      setToDate(iso(addDays(now, 1)));
      setToTime(lesson.time || "15:00");
    }
  }, [lesson, now]);

  const dateConflicts = useMemo(() => {
    if (!canCheckConflicts || !lesson || !toDate) return [];
    const targetDay = new Date(`${toDate}T12:00:00`);
    if (!Number.isFinite(targetDay.getTime())) return [];
    const dayLessons = lessonsOnDate(students, targetDay);
    return findDateConflictsForLesson({
      studentId: lesson.id,
      targetTime: toTime || lesson.time,
      durationMin: lesson.durationMin,
      dayLessons,
    });
  }, [canCheckConflicts, lesson, toDate, toTime, students]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!lesson || !toDate) return;
    onReschedule(lesson.id, toDate, toTime || lesson.time);
    onOpenChange(false);
  };

  return (
    <Dialog open={!!lesson} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="w-[calc(100vw-1.5rem)] max-w-md rounded-2xl border border-border bg-surface p-5 text-foreground sm:p-6"
      >
        <DialogHeader className="text-left">
          <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold">
            <CalendarDays className="size-4 text-accent" />
            <span>{t("lesson_reschedule")}</span>
          </DialogTitle>
          {lesson ? (
            <p className="text-xs text-muted-foreground">
              {lesson.name} ·{" "}
              <span className="tabular-nums">
                {formatTimeInterval(lesson.time, lesson.durationMin)}
              </span>
            </p>
          ) : null}
        </DialogHeader>

        <form onSubmit={handleSubmit} className="grid gap-3.5 pt-1">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">
                {t("lesson_new_date")}
              </span>
              <DatePickerField
                value={toDate}
                onChange={(val) => setToDate(val)}
                ariaLabel={t("lesson_new_date")}
              />
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-muted-foreground">
              <span className="flex items-baseline justify-between gap-2">
                <span>{t("lesson_new_time")}</span>
                {lesson ? (
                  <span className="text-[11px] font-medium tabular-nums text-accent">
                    {formatTimeInterval(toTime || lesson.time, lesson.durationMin)}
                  </span>
                ) : null}
              </span>
              <input
                type="time"
                value={toTime}
                onChange={(e) => setToTime(e.target.value)}
                className="min-h-[40px] rounded-lg border border-border bg-background/60 px-3 py-2 text-sm font-normal tabular-nums text-foreground outline-none focus:border-accent"
              />
            </label>
          </div>

          {!canCheckConflicts ? (
            <Link
              to="/premium"
              className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-border bg-background/40 px-3 py-2 text-xs text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
            >
              <span className="flex items-center gap-1.5">
                <Lock className="size-3.5 shrink-0 text-accent" />
                <span>{t("prem_lock_reschedule")}</span>
              </span>
              <span className="shrink-0 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                Premium
              </span>
            </Link>
          ) : dateConflicts.length > 0 ? (
            <div
              role="alert"
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 [.light_&]:text-amber-900"
            >
              <div className="flex items-center gap-1.5 font-bold text-amber-300 [.light_&]:text-amber-950">
                <AlertTriangle className="size-4 shrink-0" />
                <span>{t("conflict_title")}</span>
              </div>
              <ul className="mt-1 space-y-0.5 text-amber-200/90 [.light_&]:text-amber-900">
                {dateConflicts.map((c) => (
                  <li key={c.otherId} className="tabular-nums">
                    {t("conflict_reschedule")
                      .replace("{name}", c.otherName)
                      .replace("{range}", c.otherRange)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-1 flex flex-wrap-reverse justify-end gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="min-h-11 rounded-full border border-border px-4 py-2 text-xs font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground sm:min-h-10"
            >
              {t("mob_close")}
            </button>
            <button
              type="submit"
              disabled={!toDate}
              className="min-h-11 rounded-full bg-accent px-5 py-2 text-xs font-semibold whitespace-nowrap text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-50 sm:min-h-10"
            >
              {t("lesson_reschedule_save")}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
