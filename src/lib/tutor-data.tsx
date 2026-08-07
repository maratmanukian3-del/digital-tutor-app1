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
  submitted: boolean;
  done: boolean;
  /** День недели урока: 0 — вс, 1 — пн … 6 — сб, -1 — не задан (устаревшее поле) */
  weekday?: number;
  /** Дни недели урока — можно несколько */
  weekdays?: number[];
  /** Сколько ученик уже оплатил за урок */
  paid?: number;
  /** ISO дата начала занятий — используется для статистики новых/постоянных учеников */
  since?: string;
};

/** Долг ученика = цена урока − оплачено (не меньше нуля) */
export function studentDebt(s: Student): number {
  return Math.max(0, (Number(s.price) || 0) - (Number(s.paid) || 0));
}

/** Дни недели ученика с поддержкой старого одиночного поля */
export function studentWeekdays(s: Student): number[] {
  if (Array.isArray(s.weekdays)) return s.weekdays.filter((d) => d >= 0 && d <= 6);
  return s.weekday != null && s.weekday >= 0 ? [s.weekday] : [];
}

/** Ученик считается новым первые 30 дней занятий */
export const NEW_STUDENT_DAYS = 30;


/** Одна строка в детализации столбика графика */
export type SeriesEntry = {
  id: string;
  name: string;
  time: string;
  level: string;
  /** сколько уроков вошло в столбик */
  count: number;
  /** сумма за эти уроки */
  amount: number;
  attended: boolean;
};

export type Point = { label: string; income: number; attendance: number; entries: SeriesEntry[] };

const DEFAULT_STUDENTS: Student[] = [
  {
    id: "s1",
    name: "Аня К.",
    age: 14,
    level: "B1",
    price: 400,
    time: "10:00",
    note: "Готовим ВНО",
    homework: "Unit 5, ex. 3–6",
    submitted: true,
    done: true,
    weekday: 1,
    paid: 400,
    since: "2024-09-02",
  },
  {
    id: "s2",
    name: "Максим Д.",
    age: 9,
    level: "A2",
    price: 400,
    time: "14:30",
    note: "Игровые задания",
    homework: "Карточки: family",
    submitted: false,
    done: true,
    weekday: 3,
    paid: 100,
    since: "2025-01-15",
  },
  {
    id: "s3",
    name: "Ирина С.",
    age: 31,
    level: "C1",
    price: 500,
    time: "18:00",
    note: "Business English",
    homework: "Эссе 180 слов",
    submitted: false,
    done: false,
    weekday: 5,
    paid: 0,
    since: "2025-07-15",
  },
];

const STORAGE_KEY = "tutorflow.students";

type Ctx = {
  students: Student[];
  updateStudent: (id: string, patch: Partial<Student>) => void;
  addStudent: () => void;
  removeStudent: (id: string) => void;
  lessons: Student[];
  income: { day: number; week: number; month: number };
  counts: { day: number; week: number; month: number };
  weekSeries: Point[];
  monthSeries: Point[];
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
        if (Array.isArray(parsed) && parsed.length) setStudents(parsed);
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
          level: "A1",
          price: 0,
          time: "12:00",
          note: "",
          homework: "",
          submitted: false,
          done: false,
          weekday: 1,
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
    const lessons = [...students].sort((a, b) => a.time.localeCompare(b.time));
    const day = lessons.reduce((sum, l) => sum + (Number(l.price) || 0), 0);

    // Демо-динамика: коэффициент посещаемости по дням недели / неделям месяца.
    const dayFactors = [1, 0.85, 1, 0.7, 0.9];
    const weekLabels = ["Пн", "Вт", "Ср", "Чт", "Пт"];
    const weekSeries: Point[] = weekLabels.map((label, i) => {
      const attendedCount = Math.round(lessons.length * dayFactors[i]);
      const entries: SeriesEntry[] = lessons.map((l, idx) => {
        const attended = idx < attendedCount;
        return {
          id: l.id,
          name: l.name,
          time: l.time,
          level: l.level,
          count: attended ? 1 : 0,
          amount: attended ? Number(l.price) || 0 : 0,
          attended,
        };
      });
      const income = entries.reduce((s, e) => s + e.amount, 0);
      return {
        label,
        income,
        attendance: lessons.length ? Math.round((attendedCount / lessons.length) * 100) : 0,
        entries,
      };
    });

    const weekFactors = [0.9, 1, 0.8, 0.95];
    const monthSeries: Point[] = weekFactors.map((f, i) => {
      const entries: SeriesEntry[] = lessons.map((l) => {
        const count = Math.round(5 * f);
        return {
          id: l.id,
          name: l.name,
          time: l.time,
          level: l.level,
          count,
          amount: count * (Number(l.price) || 0),
          attended: count > 0,
        };
      });
      return {
        label: `Нед. ${i + 1}`,
        income: entries.reduce((s, e) => s + e.amount, 0),
        attendance: Math.round(f * 100),
        entries,
      };
    });

    const cutoff = Date.now() - NEW_STUDENT_DAYS * 864e5;
    const total = students.length;
    const fresh = students.filter((s) => {
      const t = s.since ? Date.parse(s.since) : NaN;
      return Number.isFinite(t) && t >= cutoff;
    }).length;
    const regular = total - fresh;
    const newShare = total ? Math.round((fresh / total) * 100) : 0;
    return {
      students,
      updateStudent,
      addStudent,
      removeStudent,
      lessons,
      // Week = 5 учебных дней, месяц = 21 учебный день — считается от суммы за день.
      income: { day, week: day * 5, month: day * 21 },
      counts: { day: lessons.length, week: lessons.length * 5, month: lessons.length * 21 },
      weekSeries,
      monthSeries,
      studentStats: { total, fresh, regular, newShare },
    };
  }, [students, updateStudent, addStudent, removeStudent]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useTutorData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useTutorData must be used within TutorDataProvider");
  return ctx;
}
