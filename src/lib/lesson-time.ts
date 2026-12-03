export const DEFAULT_LESSON_DURATION_MIN = 60;
export const LESSON_DURATION_PRESETS = [30, 45, 60, 90] as const;

export function normalizeDurationMin(value: unknown): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_LESSON_DURATION_MIN;
  return Math.min(300, Math.max(15, Math.round(n)));
}

export function parseTimeToMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((time ?? "").trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

export function addMinutesToClock(
  time: string,
  minutes: number,
): { time: string; dayOffset: number } {
  const parsed = parseTimeToMinutes(time);
  const start = parsed ?? 12 * 60;
  const total = start + minutes;
  const dayOffset = Math.floor(total / 1440);
  const mod = ((total % 1440) + 1440) % 1440;
  const nh = Math.floor(mod / 60);
  const nm = mod % 60;
  return {
    time: `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`,
    dayOffset,
  };
}

export function formatTimeInterval(startTime: string, durationMin?: number): string {
  const cleanStart = (startTime || "12:00").trim();
  const parsed = parseTimeToMinutes(cleanStart);
  const normalizedStart =
    parsed != null
      ? `${String(Math.floor(parsed / 60)).padStart(2, "0")}:${String(parsed % 60).padStart(2, "0")}`
      : "12:00";
  const dur = normalizeDurationMin(durationMin);
  const end = addMinutesToClock(normalizedStart, dur).time;
  return `${normalizedStart}–${end}`;
}

export type LessonScheduleLike = {
  id: string;
  name: string;
  time: string;
  durationMin?: number;
  weekday?: number;
  weekdays?: number[];
  dayTimes?: Record<number, string>;
};

export function extractWeekdays(s: Pick<LessonScheduleLike, "weekdays" | "weekday">): number[] {
  if (Array.isArray(s.weekdays)) {
    return [...new Set(s.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))];
  }
  return s.weekday != null && s.weekday >= 0 && s.weekday <= 6 ? [s.weekday] : [];
}

export function studentTimeForWeekday(
  s: Pick<LessonScheduleLike, "time" | "dayTimes">,
  weekday: number,
): string {
  const override = s.dayTimes?.[weekday]?.trim() ?? "";
  if (parseTimeToMinutes(override) != null) return override;
  return (s.time || "12:00").trim() || "12:00";
}

export function studentHasCustomDayTimes(
  s: Pick<LessonScheduleLike, "time" | "weekdays" | "weekday" | "dayTimes">,
): boolean {
  const days = extractWeekdays(s);
  const baseTime = (s.time || "12:00").trim();
  return days.some((wd) => {
    const custom = s.dayTimes?.[wd]?.trim();
    return Boolean(custom && parseTimeToMinutes(custom) != null && custom !== baseTime);
  });
}

export function intervalsOverlap(
  startA: number,
  durA: number,
  startB: number,
  durB: number,
): boolean {
  const endA = startA + durA;
  const endB = startB + durB;
  return startA < endB && startB < endA;
}

export type RecurringScheduleConflict = {
  weekday: number;
  range: string;
  otherId: string;
  otherName: string;
  otherRange: string;
  otherDurationMin: number;
};

export function findRecurringConflictsForStudent(
  draft: LessonScheduleLike,
  others: LessonScheduleLike[],
): RecurringScheduleConflict[] {
  const draftDays = extractWeekdays(draft);
  if (draftDays.length === 0) return [];
  const durA = normalizeDurationMin(draft.durationMin);
  const conflicts: RecurringScheduleConflict[] = [];

  for (const wd of draftDays) {
    const timeA = studentTimeForWeekday(draft, wd);
    const startA = parseTimeToMinutes(timeA);
    if (startA == null) continue;
    const range = formatTimeInterval(timeA, durA);

    for (const other of others) {
      if (other.id === draft.id) continue;
      if (!extractWeekdays(other).includes(wd)) continue;
      const timeB = studentTimeForWeekday(other, wd);
      const startB = parseTimeToMinutes(timeB);
      if (startB == null) continue;
      const durB = normalizeDurationMin(other.durationMin);
      if (intervalsOverlap(startA, durA, startB, durB)) {
        conflicts.push({
          weekday: wd,
          range,
          otherId: other.id,
          otherName: other.name,
          otherRange: formatTimeInterval(timeB, durB),
          otherDurationMin: durB,
        });
      }
    }
  }

  return conflicts;
}

export type DateScheduleConflict = {
  otherId: string;
  otherName: string;
  otherTime: string;
  otherRange: string;
  otherDurationMin: number;
};

export function findDateConflictsForLesson(params: {
  studentId: string;
  targetTime: string;
  durationMin?: number;
  dayLessons: { id: string; name: string; time: string; durationMin?: number }[];
}): DateScheduleConflict[] {
  const startA = parseTimeToMinutes(params.targetTime);
  if (startA == null) return [];
  const durA = normalizeDurationMin(params.durationMin);
  const out: DateScheduleConflict[] = [];

  for (const lesson of params.dayLessons) {
    if (lesson.id === params.studentId) continue;
    const startB = parseTimeToMinutes(lesson.time);
    if (startB == null) continue;
    const durB = normalizeDurationMin(lesson.durationMin);
    if (intervalsOverlap(startA, durA, startB, durB)) {
      out.push({
        otherId: lesson.id,
        otherName: lesson.name,
        otherTime: lesson.time,
        otherRange: formatTimeInterval(lesson.time, durB),
        otherDurationMin: durB,
      });
    }
  }

  return out;
}
