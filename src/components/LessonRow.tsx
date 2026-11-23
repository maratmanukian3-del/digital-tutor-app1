import { Ban, CalendarPlus, Check, Clock3, MoveRight, Send, Undo2, UserX, X } from "lucide-react";
import { useMemo, useState } from "react";

import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { googleCalendarUrl } from "@/lib/ics";
import { reminderMessage, telegramUrl } from "@/lib/messaging";
import { addDays, iso, lessonsForDate, type Slot, useTutorData } from "@/lib/tutor-data";

const STATUS_STYLE: Record<Slot["status"], string> = {
  scheduled: "border-border/70 text-muted-foreground",
  done: "border-accent/40 bg-accent/10 text-accent",
  absent: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  canceled: "border-destructive/40 bg-destructive/10 text-destructive",
};

function StatusBadge({ status }: { status: Slot["status"] }) {
  const { t } = useSettings();
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLE[status]}`}
    >
      {t(`feat_status_${status}`)}
    </span>
  );
}

function ActionButton({
  onClick,
  icon: Icon,
  children,
  active,
  danger,
}: {
  onClick: () => void;
  icon: typeof Check;
  children: React.ReactNode;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
        active
          ? "border-accent/50 bg-accent/10 text-accent"
          : danger
            ? "border-border/70 text-muted-foreground hover:border-destructive/50 hover:text-destructive"
            : "border-border/70 text-muted-foreground hover:border-accent/40 hover:text-accent"
      }`}
    >
      <Icon className="size-3" />
      {children}
    </button>
  );
}

export function LessonRow({ slot, showPrice = true }: { slot: Slot; showPrice?: boolean }) {
  const { t, settings } = useSettings();
  const { students, markLesson, moveStudentLesson, undoStudentMove } = useTutorData();
  const [moveOpen, setMoveOpen] = useState(false);
  const [to, setTo] = useState(() => iso(addDays(new Date(`${slot.date}T00:00:00`), 1)));
  const [time, setTime] = useState(slot.time);

  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const student = slot.student;
  const price = student.completedLessons?.[slot.date] ?? student.price;
  const message = reminderMessage(student, slot.date, slot.time, locale, t("feat_reminder_text"));
  const conflict = useMemo(() => {
    if (!moveOpen) return false;
    return lessonsForDate(students, new Date(`${to}T12:00:00`)).some(
      (other) => other.student.id === student.id,
    );
  }, [moveOpen, to, students, student.id]);

  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="w-12 shrink-0 font-display text-sm font-bold text-accent">
          {slot.time}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-semibold">{student.name}</span>
            <StatusBadge status={slot.status} />
            {slot.movedFrom ? (
              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent">
                {t("feat_moved_from")} {slot.movedFrom.slice(5)}
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            {student.level ? <span>{student.level}</span> : null}
            <span className="inline-flex items-center gap-1">
              <Clock3 className="size-3" />
              {slot.durationMin} {t("feat_min")}
            </span>
            {showPrice ? (
              <span>
                · {price.toLocaleString(locale)} {cur}
              </span>
            ) : null}
          </span>
        </span>

        <span className="flex w-full flex-wrap items-center gap-1.5 sm:justify-end">
          {slot.status === "done" ? (
            <button
              type="button"
              onClick={() => markLesson(student.id, slot.date, null)}
              className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-3 py-1 text-[11px] font-semibold text-accent"
            >
              <Check className="size-3" /> {t("feat_status_done")}
              <X className="size-3 opacity-60" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => markLesson(student.id, slot.date, "done")}
              className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-[11px] font-semibold text-accent transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <Check className="size-3" /> {t("feat_mark_done")}
            </button>
          )}

          <ActionButton
            icon={UserX}
            active={slot.status === "absent"}
            onClick={() =>
              markLesson(student.id, slot.date, slot.status === "absent" ? null : "absent")
            }
          >
            {t("feat_mark_absent")}
          </ActionButton>
          <ActionButton
            icon={Ban}
            danger
            active={slot.status === "canceled"}
            onClick={() =>
              markLesson(student.id, slot.date, slot.status === "canceled" ? null : "canceled")
            }
          >
            {t("feat_mark_cancel")}
          </ActionButton>

          {slot.movedFrom ? (
            <ActionButton icon={Undo2} onClick={() => undoStudentMove(student.id, slot.movedFrom!)}>
              {t("feat_move_undo")}
            </ActionButton>
          ) : (
            <ActionButton icon={MoveRight} onClick={() => setMoveOpen((v) => !v)}>
              {t("feat_move")}
            </ActionButton>
          )}

          <a
            href={telegramUrl(student, message)}
            target="_blank"
            rel="noopener noreferrer"
            title={t("feat_telegram_hint")}
            className="inline-flex size-7 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
          >
            <Send className="size-3" />
          </a>
          <a
            href={googleCalendarUrl(
              slot,
              `Урок: ${student.name}`,
              `${student.level}${student.materials ? ` · ${student.materials}` : ""}`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            title={t("feat_gcal")}
            className="inline-flex size-7 items-center justify-center rounded-full border border-border/70 text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent"
          >
            <CalendarPlus className="size-3" />
          </a>
        </span>
      </div>

      {moveOpen ? (
        <div className="mt-2 rounded-xl border border-border/60 bg-background/40 p-3">
          <div className="mb-2 text-xs font-semibold text-muted-foreground">
            {t("feat_move_title")}
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
              {t("feat_move_date")}
              <input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-accent"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
              {t("feat_move_time")}
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-accent"
              />
            </label>
            <button
              type="button"
              disabled={conflict || !to}
              onClick={() => {
                moveStudentLesson(student.id, slot.date, to, time);
                setMoveOpen(false);
              }}
              className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-accent-foreground disabled:opacity-40"
            >
              {t("feat_move_apply")}
            </button>
            <button
              type="button"
              onClick={() => setMoveOpen(false)}
              className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold text-muted-foreground"
            >
              {t("cancel")}
            </button>
          </div>
          {conflict ? (
            <p className="mt-2 text-[11px] font-semibold text-destructive">
              {t("feat_move_conflict")}
            </p>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
