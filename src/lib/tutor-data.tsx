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
  /** ISO дата начала занятий — используется для статистики новых/постоянных учеников */
  since?: string;
};

/** Ученик считается новым первые 30 дней занятий */
export const NEW_STUDENT_DAYS = 30;

export type Point = { label: string; income: number; attendance: number };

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
    return {
      students,
      updateStudent,
      addStudent,
      removeStudent,
      lessons,
      // Week = 5 учебных дней, месяц = 21 учебный день — считается от суммы за день.
      income: { day, week: day * 5, month: day * 21 },
      counts: { day: lessons.length, week: lessons.length * 5, month: lessons.length * 21 },
    };
  }, [students, updateStudent, addStudent, removeStudent]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useTutorData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useTutorData must be used within TutorDataProvider");
  return ctx;
}
