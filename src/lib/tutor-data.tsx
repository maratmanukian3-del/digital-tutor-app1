import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useSettings } from "./app-settings";
import { useSubscription } from "./subscription";
import type { StudentFile } from "./file-storage";

export type { StudentFile };

export type Student = {
  id: string;
  name: string;
  age: number;
  level: string;
  price: number;
  time: string;
  note: string;
  homework: string;
  /** ISO дата, когда задано домашнее задание */
  homeworkDate?: string;
  /** Материалы: учебник, ссылки и т.д. */
  materials?: string;
  submitted: boolean;
  done: boolean;
  doneDate?: string;
  /** Confirmed lesson amounts, keyed by local calendar date. */
  completedLessons?: Record<string, number>;
  /** Устаревшее поле одиночного дня */
  weekday?: number;
  /** Дни недели урока — можно несколько */
  weekdays?: number[];
  /** Сколько ученик уже оплатил за урок (устаревшее) */
  paid?: number;
  /** Дата оплаты (базовая, повторяется каждый месяц) */
  payDue?: string;
  /** Сумма ежемесячной оплаты */
  payAmount?: number;
  /** Дата платежа, который отмечен как оплаченный */
  paidUntil?: string;
  /** Дата следующей оплаты (может задаваться вручную репетитором, например при оплате за 2+ мес) */
  nextPayDue?: string;
  /** ISO дата начала занятий */
  since?: string;
  /** Прикрепленные файлы учебников, электронных книг и методичек */
  files?: StudentFile[];
};

function daysInMonth(y: number, m: number): number {
  return new Date(y, m + 1, 0).getDate();
}

/** Дни недели ученика с поддержкой старого одиночного поля */
export function studentWeekdays(s: Student): number[] {
  if (Array.isArray(s.weekdays))
    return [...new Set(s.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))];
  return s.weekday != null && s.weekday >= 0 && s.weekday <= 6 ? [s.weekday] : [];
}

/** Расчет ежемесячной суммы по умолчанию (кол-во уроков в неделю × 4 недели × цена урока) */
export function defaultMonthlyAmount(s: Student): number {
  const days = studentWeekdays(s).length;
  const lessonsPerWeek = days > 0 ? days : 1;
  const lessonsPerMonth = lessonsPerWeek * 4;
  return money(lessonsPerMonth * (s.price || 0));
}

/** Сумма ежемесячной оплаты (заданная вручную или автоматический расчет: уроки/нед × 4) */
export function paymentAmount(s: Student): number {
  if (s.payAmount != null) return money(s.payAmount);
  return defaultMonthlyAmount(s);
}

/** Актуальная дата оплаты в текущем цикле (последняя наступившая или будущая базовая) */
export function currentDueDate(s: Student, now = new Date()): string | null {
  if (!s.payDue) return null;
  const base = new Date(`${s.payDue}T00:00:00`);
  if (!Number.isFinite(base.getTime()) || iso(base) !== s.payDue) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (base > today) return iso(base);
  let cur = new Date(
    today.getFullYear(),
    today.getMonth(),
    Math.min(base.getDate(), daysInMonth(today.getFullYear(), today.getMonth())),
  );
  if (cur > today) {
    const previous = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    cur = new Date(
      previous.getFullYear(),
      previous.getMonth(),
      Math.min(base.getDate(), daysInMonth(previous.getFullYear(), previous.getMonth())),
    );
  }
  return iso(cur);
}

/** Добавить указанное количество месяцев к ISO дате с сохранением дня */
export function addMonthsToIso(isoDate: string, months: number): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (!Number.isFinite(d.getTime())) return isoDate;
  const baseDay = d.getDate();
  const totalMonths = d.getFullYear() * 12 + d.getMonth() + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const targetDay = Math.min(baseDay, daysInMonth(targetYear, targetMonth));
  const res = new Date(targetYear, targetMonth, targetDay);
  return iso(res);
}

/** Дата следующей оплаты (в следующем месячном цикле или заданная вручную репетитором) */
export function nextPaymentDate(s: Student, now = new Date()): string | null {
  if (s.nextPayDue) return s.nextPayDue;
  const due = currentDueDate(s, now);
  if (!due || !s.payDue) return null;
  return addMonthsToIso(due, 1);
}

/** Оплачен ли текущий месяц / период */
export function isPaymentPaid(s: Student, now = new Date()): boolean {
  if (s.nextPayDue && s.paidUntil) {
    const today = iso(now);
    if (today <= s.nextPayDue) return true;
  }
  const due = currentDueDate(s, now);
  return !!due && s.paidUntil === due;
}

/** Дата оплаты прошла, а платежа нет */
export function isPaymentOverdue(s: Student, now = new Date()): boolean {
  if (s.nextPayDue && s.paidUntil) {
    const today = iso(now);
    if (today <= s.nextPayDue) return false;
    return s.nextPayDue < today;
  }
  const due = currentDueDate(s, now);
  if (!due) return false;
  return !isPaymentPaid(s, now) && due < iso(now);
}

/** Долг ученика: сумма просроченного платежа */
export function studentDebt(s: Student, now = new Date()): number {
  return isPaymentOverdue(s, now) ? paymentAmount(s) : 0;
}

export const NEW_STUDENT_DAYS = 30;

export type SeriesEntry = {
  id: string;
  name: string;
  time: string;
  level: string;
  count: number;
  amount: number;
  attended: boolean;
};

export type Point = {
  label: string;
  /** ISO дата столбика */
  date: string;
  income: number;
  attendance: number;
  entries: SeriesEntry[];
};

const DEFAULT_STUDENTS: Student[] = [];
const STORAGE_KEY = "tutorflow.students.v2";

/* ---------- Даты ---------- */

export function iso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function startOfWeek(d: Date, weekStart: "mon" | "sun" = "mon"): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const shift = weekStart === "mon" ? (x.getDay() + 6) % 7 : x.getDay();
  x.setDate(x.getDate() - shift);
  return x;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() + n);
  return x;
}

export function eachDay(from: Date, to: Date): Date[] {
  const out: Date[] = [];
  let cur = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  while (cur <= end) {
    out.push(cur);
    cur = addDays(cur, 1);
  }
  return out;
}

/** Начал ли ученик заниматься к этой дате */
function startedBy(s: Student, date: Date): boolean {
  if (!s.since) return true;
  const t = Date.parse(s.since);
  if (!Number.isFinite(t)) return true;
  return s.since.slice(0, 10) <= iso(date);
}

/** Уроки, которые приходятся на конкретную дату */
export function lessonsOnDate(students: Student[], date: Date): Student[] {
  const wd = date.getDay();
  return students
    .filter((s) => studentWeekdays(s).includes(wd) && startedBy(s, date))
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** Уроки на сегодня; ученики без выбранных дней показываются как незапланированные */
export function lessonsToday(students: Student[], date = new Date()): Student[] {
  const scheduled = lessonsOnDate(students, date);
  const unscheduled = students.filter((s) => studentWeekdays(s).length === 0 && startedBy(s, date));
  return [...scheduled, ...unscheduled].sort((a, b) => a.time.localeCompare(b.time));
}

/** Прошло ли время урока сегодня */
export function lessonTimePassed(time: string, now = new Date()): boolean {
  const [h, m] = (time || "00:00").split(":").map(Number);
  return now.getHours() * 60 + now.getMinutes() >= (h || 0) * 60 + (m || 0);
}

/** Сумма дохода за период (плановая) */
export function rangeIncome(students: Student[], from: Date, to: Date): number {
  return sumMoney(eachDay(from, to).flatMap((d) => lessonsOnDate(students, d).map((l) => l.price)));
}

export function rangeCount(students: Student[], from: Date, to: Date): number {
  return eachDay(from, to).reduce((sum, d) => sum + lessonsOnDate(students, d).length, 0);
}

export function money(value: unknown): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round((n + Number.EPSILON) * 100) / 100 : 0;
}

export function sumMoney(values: number[]): number {
  return values.reduce((sum, value) => sum + Math.round(money(value) * 100), 0) / 100;
}

export function recordLesson(s: Student, done: boolean, now = new Date()): Student {
  const key = iso(now);
  const completedLessons = { ...s.completedLessons };
  if (done) completedLessons[key] ??= money(s.price);
  else delete completedLessons[key];
  return { ...s, done, doneDate: key, completedLessons };
}

export function earnedIncome(students: Student[], from: Date, to: Date, now = new Date()): number {
  return sumMoney(
    buildPoints(
      students,
      from,
      to,
      new Set(students.filter((s) => s.done && s.doneDate === iso(now)).map((s) => s.id)),
      now,
    ).map((p) => p.income),
  );
}

/** Столбики графика: по одному на каждый день периода */
export function buildPoints(
  students: Student[],
  from: Date,
  to: Date,
  doneIds: Set<string>,
  now = new Date(),
): Point[] {
  const today = iso(now);
  return eachDay(from, to).map((d) => {
    const key = iso(d);
    const scheduled = lessonsOnDate(students, d);
    const list = [
      ...scheduled,
      ...students.filter(
        (s) =>
          !scheduled.some((l) => l.id === s.id) &&
          (s.completedLessons?.[key] != null || (key === today && doneIds.has(s.id))),
      ),
    ];
    const entries: SeriesEntry[] = list.map((l) => {
      const attended =
        key <= today && (l.completedLessons?.[key] != null || (key === today && doneIds.has(l.id)));
      return {
        id: l.id,
        name: l.name,
        time: l.time,
        level: l.level,
        count: 1,
        amount: money(l.completedLessons?.[key] ?? l.price),
        attended,
      };
    });
    const attendedCount = entries.filter((e) => e.attended).length;
    return {
      label: String(d.getDate()),
      date: key,
      income: sumMoney(entries.filter((e) => e.attended).map((e) => e.amount)),
      attendance: entries.length ? Math.round((attendedCount / entries.length) * 100) : 0,
      entries,
    };
  });
}

type Ctx = {
  students: Student[];
  activeStudents: Student[];
  now: Date;
  updateStudent: (id: string, patch: Partial<Student>) => void;
  addStudent: () => void;
  removeStudent: (id: string) => void;
  /** Уроки на сегодня */
  lessons: Student[];
  income: { day: number; week: number; month: number };
  counts: { day: number; week: number; month: number };
  studentStats: { total: number; fresh: number; regular: number; newShare: number };
};

const DataContext = createContext<Ctx | null>(null);

export function TutorDataProvider({ children }: { children: ReactNode }) {
  const [students, setStudents] = useState<Student[]>(DEFAULT_STUDENTS);
  const { settings } = useSettings();
  const { studentLimit } = useSubscription();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Student[];
        if (Array.isArray(parsed)) {
          const today = iso(new Date());
          const migrated = parsed.map((s) => (s.done && !s.doneDate ? recordLesson(s, true) : s));
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
          setStudents(migrated.map((s) => ({ ...s, done: s.completedLessons?.[today] != null })));
        }
      }
    } catch {
      /* ignore */
    }
  }, []);

  const persist = useCallback((next: Student[]) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    return next;
  }, []);

  const updateStudent = useCallback(
    (id: string, patch: Partial<Student>) => {
      setStudents((prev) =>
        persist(
          prev.map((s) => {
            if (s.id !== id) return s;
            const next = { ...s, ...patch, price: money(patch.price ?? s.price) };
            return patch.done != null ? recordLesson(next, patch.done) : next;
          }),
        ),
      );
    },
    [persist],
  );

  const addStudent = useCallback(() => {
    setStudents((prev) =>
      persist([
        ...prev,
        {
          id: `s${Date.now()}`,
          name: "Новый ученик",
          age: 12,
          level: "",
          price: 0,
          time: "12:00",
          note: "",
          homework: "",
          materials: "",
          submitted: false,
          done: false,
          weekdays: [],
          paid: 0,
          since: iso(new Date()),
        },
      ]),
    );
  }, [persist]);

  const removeStudent = useCallback(
    (id: string) => {
      setStudents((prev) => persist(prev.filter((s) => s.id !== id)));
    },
    [persist],
  );

  const value = useMemo<Ctx>(() => {
    const activeStudents = students
      .slice(0, studentLimit)
      .map((s) => ({ ...s, done: s.completedLessons?.[iso(now)] != null }));
    const lessons = lessonsToday(activeStudents, now);
    const doneToday = lessons.filter((l) => l.done);
    const day = sumMoney(doneToday.map((l) => l.completedLessons?.[iso(now)] ?? l.price));

    const weekFrom = startOfWeek(now, settings.weekStart);
    const weekTo = addDays(weekFrom, 6);
    const monthFrom = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthTo = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const earned = (from: Date, to: Date) => earnedIncome(activeStudents, from, to, now);
    const cutoff = Date.now() - NEW_STUDENT_DAYS * 864e5;
    const total = students.length;
    const fresh = students.filter((s) => {
      const t = s.since ? Date.parse(s.since) : NaN;
      return Number.isFinite(t) && t >= cutoff;
    }).length;
    const regular = total - fresh;

    return {
      students,
      activeStudents,
      now,
      updateStudent,
      addStudent,
      removeStudent,
      lessons,
      income: {
        day,
        week: earned(weekFrom, weekTo),
        month: earned(monthFrom, monthTo),
      },
      counts: {
        day: lessons.length,
        week: rangeCount(activeStudents, weekFrom, weekTo),
        month: rangeCount(activeStudents, monthFrom, monthTo),
      },
      studentStats: {
        total,
        fresh,
        regular,
        newShare: total ? Math.round((fresh / total) * 100) : 0,
      },
    };
  }, [students, studentLimit, now, settings.weekStart, updateStudent, addStudent, removeStudent]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useTutorData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useTutorData must be used within TutorDataProvider");
  return ctx;
}
