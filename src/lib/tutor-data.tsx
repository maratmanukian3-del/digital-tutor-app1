import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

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
  /** ISO дата начала занятий */
  since?: string;
};

function daysInMonth(y: number, m: number): number {
  return new Date(y, m + 1, 0).getDate();
}

/** Сумма ежемесячной оплаты (по умолчанию — цена урока) */
export function paymentAmount(s: Student): number {
  return Number(s.payAmount) || Number(s.price) || 0;
}

/** Актуальная дата оплаты в текущем цикле (последняя наступившая или будущая базовая) */
export function currentDueDate(s: Student, now = new Date()): string | null {
  if (!s.payDue) return null;
  const t = Date.parse(`${s.payDue}T00:00:00`);
  if (!Number.isFinite(t)) return null;
  const base = new Date(t);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let cur = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  for (let i = 0; i < 600; i++) {
    const y = cur.getFullYear();
    const m = cur.getMonth() + 1;
    const next = new Date(y, m, Math.min(base.getDate(), daysInMonth(y, m)));
    if (next <= today) cur = next;
    else break;
  }
  return iso(cur);
}

/** Оплачен ли текущий месяц */
export function isPaymentPaid(s: Student, now = new Date()): boolean {
  const due = currentDueDate(s, now);
  return !!due && s.paidUntil === due;
}

/** Дата оплаты прошла, а платежа нет */
export function isPaymentOverdue(s: Student, now = new Date()): boolean {
  const due = currentDueDate(s, now);
  if (!due) return false;
  return !isPaymentPaid(s, now) && due < iso(now);
}

/** Долг ученика: сумма просроченного платежа */
export function studentDebt(s: Student, now = new Date()): number {
  return isPaymentOverdue(s, now) ? paymentAmount(s) : 0;
}


/** Дни недели ученика с поддержкой старого одиночного поля */
export function studentWeekdays(s: Student): number[] {
  if (Array.isArray(s.weekdays)) return s.weekdays.filter((d) => d >= 0 && d <= 6);
  return s.weekday != null && s.weekday >= 0 ? [s.weekday] : [];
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
  return new Date(t) <= addDays(date, 1);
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
  const unscheduled = students.filter((s) => studentWeekdays(s).length === 0);
  return [...scheduled, ...unscheduled].sort((a, b) => a.time.localeCompare(b.time));
}

/** Прошло ли время урока сегодня */
export function lessonTimePassed(time: string, now = new Date()): boolean {
  const [h, m] = (time || "00:00").split(":").map(Number);
  return now.getHours() * 60 + now.getMinutes() >= (h || 0) * 60 + (m || 0);
}

/** Сумма дохода за период (плановая) */
export function rangeIncome(students: Student[], from: Date, to: Date): number {
  return eachDay(from, to).reduce(
    (sum, d) => sum + lessonsOnDate(students, d).reduce((s, l) => s + (Number(l.price) || 0), 0),
    0,
  );
}

export function rangeCount(students: Student[], from: Date, to: Date): number {
  return eachDay(from, to).reduce((sum, d) => sum + lessonsOnDate(students, d).length, 0);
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
    const list = lessonsOnDate(students, d);
    const entries: SeriesEntry[] = list.map((l) => {
      const attended =
        key < today ? true : key === today ? doneIds.has(l.id) || lessonTimePassed(l.time, now) : false;
      return {
        id: l.id,
        name: l.name,
        time: l.time,
        level: l.level,
        count: 1,
        amount: Number(l.price) || 0,
        attended,
      };
    });
    const attendedCount = entries.filter((e) => e.attended).length;
    return {
      label: String(d.getDate()),
      date: key,
      income: entries.reduce((s, e) => s + e.amount, 0),
      attendance: entries.length ? Math.round((attendedCount / entries.length) * 100) : 0,
      entries,
    };
  });
}

type Ctx = {
  students: Student[];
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

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Student[];
        if (Array.isArray(parsed)) setStudents(parsed);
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
      setStudents((prev) => persist(prev.map((s) => (s.id === id ? { ...s, ...patch } : s))));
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
          since: new Date().toISOString().slice(0, 10),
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
    const now = new Date();
    const lessons = lessonsToday(students, now);
    const doneToday = lessons.filter((l) => l.done);
    const day = doneToday.reduce((sum, l) => sum + (Number(l.price) || 0), 0);

    const weekFrom = startOfWeek(now, "mon");
    const weekTo = addDays(weekFrom, 6);
    const monthFrom = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthTo = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const yesterday = addDays(now, -1);
    // Учитываем только проведённые уроки: прошедшие дни + отмеченные сегодня
    const earned = (from: Date, to: Date) => {
      const end = to < yesterday ? to : yesterday;
      const past = from <= end ? rangeIncome(students, from, end) : 0;
      const todayIn = iso(now) >= iso(from) && iso(now) <= iso(to) ? day : 0;
      return past + todayIn;
    };
    const cutoff = Date.now() - NEW_STUDENT_DAYS * 864e5;
    const total = students.length;
    const fresh = students.filter((s) => {
      const t = s.since ? Date.parse(s.since) : NaN;
      return Number.isFinite(t) && t >= cutoff;
    }).length;
    const regular = total - fresh;

    return {
      students,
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
        week: rangeCount(students, weekFrom, weekTo),
        month: rangeCount(students, monthFrom, monthTo),
      },
      studentStats: {
        total,
        fresh,
        regular,
        newShare: total ? Math.round((fresh / total) * 100) : 0,
      },
    };
  }, [students, updateStudent, addStudent, removeStudent]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useTutorData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useTutorData must be used within TutorDataProvider");
  return ctx;
}
