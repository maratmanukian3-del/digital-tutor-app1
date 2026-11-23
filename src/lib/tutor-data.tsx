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

/** Статус урока на конкретную дату */
export type LessonStatus = "done" | "absent" | "canceled";

/** Отметка урока на конкретную дату */
export type LessonMark = {
  status: LessonStatus;
  note?: string;
};

/** Перенос урока с даты `from` (ключ в `moves`) на дату `to` */
export type LessonMove = {
  to: string;
  time?: string;
  note?: string;
};

/** Запись о платеже ученика */
export type Payment = {
  id: string;
  /** Дата фактической оплаты (ISO) */
  date: string;
  /** Сумма платежа */
  amount: number;
  /** К какому сроку относится платёж (ISO), если указан вручную */
  due?: string;
  /** Способ: наличные, карта, перевод */
  method?: string;
  note?: string;
};

/** Урок из расписания на конкретную дату */
export type Slot = {
  student: Student;
  /** ISO дата урока */
  date: string;
  /** Время начала с учётом переноса */
  time: string;
  status: "scheduled" | LessonStatus;
  /** Если урок перенесён сюда — исходная дата */
  movedFrom?: string;
  /** Если урок перенесён отсюда — новая дата */
  movedTo?: string;
  durationMin: number;
};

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
  /** ISO дата начала занятий */
  since?: string;
  /** Длительность урока в минутах (по умолчанию 60) */
  durationMin?: number;
  /** Отметки статусов по датам: проведён / не пришёл / отменён */
  marks?: Record<string, LessonMark>;
  /** Переносы: дата → новая дата и время */
  moves?: Record<string, LessonMove>;
  /** История платежей */
  payments?: Payment[];
  /** Telegram для напоминаний (без @) */
  telegram?: string;
  /** Телефон для напоминаний */
  phone?: string;
  /** Демонстрационный ученик из онбординга */
  demo?: boolean;
};

function daysInMonth(y: number, m: number): number {
  return new Date(y, m + 1, 0).getDate();
}

/** Сумма ежемесячной оплаты (по умолчанию — цена урока) */
export function paymentAmount(s: Student): number {
  return money(s.payAmount ?? s.price);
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

/** Оплачен ли текущий месяц */
export function isPaymentPaid(s: Student, now = new Date()): boolean {
  const due = currentDueDate(s, now);
  if (!due) return false;
  const cycle = paymentCycles(s, now).find((c) => c.due === due);
  if (!cycle) return paymentAmount(s) === 0;
  return cycle.paid + Number.EPSILON >= cycle.amount;
}

/** Дата оплаты прошла, а платежа нет */
export function isPaymentOverdue(s: Student, now = new Date()): boolean {
  return studentDebt(s, now) > 0;
}

/** Долг ученика: сумма просроченных и неоплаченных сроков */
export function studentDebt(s: Student, now = new Date()): number {
  const today = iso(now);
  return sumMoney(
    paymentCycles(s, now)
      .filter((cycle) => cycle.due < today && cycle.paid + Number.EPSILON < cycle.amount)
      .map((cycle) => money(cycle.amount - cycle.paid)),
  );
}

/** Разбор ISO-даты без сдвига часового пояса */
export function parseISODate(value: string | undefined | null): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isFinite(d.getTime()) ? d : null;
}

/**
 * История платежей. Если новых записей нет, но есть устаревшая отметка
 * `paidUntil`, она превращается в единственный платёж — старые данные
 * продолжают работать без миграции.
 */
export function paymentRecords(s: Student): Payment[] {
  const list = (s.payments ?? [])
    .filter((p) => money(p.amount) > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (list.length) return list;
  if (s.paidUntil)
    return [
      {
        id: `legacy-${s.paidUntil}`,
        date: s.paidUntil,
        amount: paymentAmount(s),
        due: s.paidUntil,
        note: "legacy",
      },
    ];
  return [];
}

/** Все ежемесячные сроки оплаты с начала занятий до текущего цикла */
export function cycleDueDates(s: Student, now = new Date()): string[] {
  const base = parseISODate(s.payDue);
  if (!base) return [];
  const since = parseISODate(s.since);
  const endMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  let cursor = new Date(base.getFullYear(), base.getMonth(), 1);
  if (since) {
    const sinceMonth = new Date(since.getFullYear(), since.getMonth(), 1);
    if (sinceMonth > cursor) cursor = sinceMonth;
  }
  const out: string[] = [];
  let guard = 0;
  while (cursor <= endMonth && guard++ < 36) {
    const day = Math.min(base.getDate(), daysInMonth(cursor.getFullYear(), cursor.getMonth()));
    const due = iso(new Date(cursor.getFullYear(), cursor.getMonth(), day));
    if (!s.since || due >= s.since.slice(0, 10)) out.push(due);
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  }
  if (!out.length && base > endMonth) out.push(iso(base));
  return out;
}

export type PaymentCycle = {
  due: string;
  amount: number;
  paid: number;
  /** Текущий (ближайший) цикл оплаты */
  isCurrent: boolean;
  /** Срок уже прошёл */
  overdue: boolean;
  /** Дата последнего платежа, закрывшего срок */
  paidAt: string | null;
};

/**
 * Раскладка платежей по срокам: сначала адресные платежи, затем самые
 * старые долги. Так частичная оплата закрывает долг, а не «месяц целиком».
 */
function allocatePayments(s: Student, now: Date): { cycles: PaymentCycle[]; credit: number } {
  const dues = cycleDueDates(s, now);
  const currentDue = currentDueDate(s, now);
  const amount = paymentAmount(s);
  const today = iso(now);
  const payments = paymentRecords(s).map((p) => ({ ...p, left: money(p.amount) }));
  const cycles: PaymentCycle[] = dues.map((due) => ({
    due,
    amount,
    paid: 0,
    isCurrent: due === currentDue,
    overdue: due < today,
    paidAt: null,
  }));

  // устаревшая отметка «оплачено до» закрывает все сроки до неё включительно
  for (const legacy of payments) {
    if (legacy.note !== "legacy") continue;
    const until = legacy.due ?? legacy.date;
    for (const cycle of cycles) {
      if (cycle.due > until) continue;
      cycle.paid = cycle.amount;
      cycle.paidAt ??= legacy.date;
    }
    legacy.left = 0;
  }

  for (const p of payments) {
    if (!p.due || p.left <= 0) continue;
    const target = cycles.find((c) => c.due === p.due);
    if (!target) continue;
    const alloc = Math.min(p.left, Math.max(0, money(target.amount - target.paid)));
    if (alloc <= 0) continue;
    target.paid = money(target.paid + alloc);
    target.paidAt ??= p.date;
    p.left = money(p.left - alloc);
  }

  for (const cycle of cycles) {
    if (cycle.paid + Number.EPSILON >= cycle.amount) continue;
    for (const p of payments) {
      if (p.left <= 0) continue;
      if (p.due && p.due !== cycle.due) continue;
      const alloc = Math.min(p.left, money(cycle.amount - cycle.paid));
      if (alloc <= 0) continue;
      cycle.paid = money(cycle.paid + alloc);
      cycle.paidAt ??= p.date;
      p.left = money(p.left - alloc);
      if (cycle.paid + Number.EPSILON >= cycle.amount) break;
    }
  }

  return { cycles, credit: sumMoney([...payments.map((p) => p.left)]) };
}

export function paymentCycles(s: Student, now = new Date()): PaymentCycle[] {
  return allocatePayments(s, now).cycles;
}

/** Аванс: платежи сверх всех закрытых сроков */
export function paymentCredit(s: Student, now = new Date()): number {
  return allocatePayments(s, now).credit;
}

/** Синхронизация устаревшего `paidUntil` с историей платежей */
function syncPaidUntil(s: Student): Student {
  const due = currentDueDate(s);
  const cycle = due ? paymentCycles(s).find((c) => c.due === due) : null;
  const paid = !!cycle && cycle.paid + Number.EPSILON >= cycle.amount;
  return { ...s, paidUntil: paid ? (due ?? undefined) : undefined };
}

/** Добавить платёж (полный или частичный) */
export function addPayment(
  s: Student,
  amount: number,
  date = new Date(),
  extra: Partial<Pick<Payment, "due" | "method" | "note">> = {},
): Student {
  const value = money(amount);
  if (value <= 0) return s;
  const payment: Payment = {
    id: `p${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
    date: iso(date),
    amount: value,
    due: extra.due,
    method: extra.method,
    note: extra.note,
  };
  const next: Student = {
    ...s,
    // устаревшая отметка превращается в обычный платёж, чтобы не потеряться
    payments: [...(s.payments?.length ? s.payments : paymentRecords(s)), payment],
    paidUntil: undefined,
  };
  return syncPaidUntil(next);
}

/** Удалить платёж из истории */
export function removePayment(s: Student, paymentId: string): Student {
  if (paymentId.startsWith("legacy-")) return { ...s, paidUntil: undefined };
  const payments = (s.payments ?? []).filter((p) => p.id !== paymentId);
  const next: Student = { ...s, payments, paidUntil: payments.length ? s.paidUntil : undefined };
  return payments.length ? syncPaidUntil(next) : next;
}

/** Дни недели ученика с поддержкой старого одиночного поля */
export function studentWeekdays(s: Student): number[] {
  if (Array.isArray(s.weekdays))
    return [...new Set(s.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))];
  return s.weekday != null && s.weekday >= 0 && s.weekday <= 6 ? [s.weekday] : [];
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
  /** Статус урока на эту дату */
  status: "scheduled" | LessonStatus;
  durationMin: number;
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

/** Длительность урока по умолчанию, мин */
export const DEFAULT_DURATION = 60;

/** Длительность урока ученика */
export function lessonDuration(s: Student): number {
  const d = Number(s.durationMin);
  return Number.isFinite(d) && d > 0 ? Math.round(d) : DEFAULT_DURATION;
}

/** Статус урока на дату: отметка → подтверждённая сумма → «по расписанию» */
export function statusOn(s: Student, date: string): "scheduled" | LessonStatus {
  const mark = s.marks?.[date];
  if (mark) return mark.status;
  return s.completedLessons?.[date] != null ? "done" : "scheduled";
}

/** Куда перенесён урок с этой даты */
export function movedFrom(s: Student, date: string): LessonMove | undefined {
  return s.moves?.[date];
}

/** С какой даты урок перенесён на эту дату */
export function movedTo(s: Student, date: string): { from: string; time?: string } | null {
  const entry = Object.entries(s.moves ?? {}).find(([, move]) => move.to === date);
  return entry ? { from: entry[0], time: entry[1].time } : null;
}

/** Все уроки на конкретную дату с учётом переносов и отметок */
export function lessonsForDate(students: Student[], date: Date): Slot[] {
  const key = iso(date);
  const wd = date.getDay();
  const slots: Slot[] = [];
  for (const s of students) {
    if (!startedBy(s, date)) continue;
    const incoming = movedTo(s, key);
    if (incoming) {
      slots.push({
        student: s,
        date: key,
        time: incoming.time ?? s.time,
        status: statusOn(s, key),
        movedFrom: incoming.from,
        durationMin: lessonDuration(s),
      });
      continue;
    }
    if (!studentWeekdays(s).includes(wd)) continue;
    // урок перенесён на другую дату — на исходной он не показывается
    if (movedFrom(s, key)) continue;
    slots.push({
      student: s,
      date: key,
      time: s.time,
      status: statusOn(s, key),
      durationMin: lessonDuration(s),
    });
  }
  return slots.sort((a, b) => a.time.localeCompare(b.time));
}

/** Уроки, которые приходятся на конкретную дату */
export function lessonsOnDate(students: Student[], date: Date): Student[] {
  const seen = new Set<string>();
  return lessonsForDate(students, date)
    .map((slot) => slot.student)
    .filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)));
}

/** Уроки на сегодня; ученики без выбранных дней показываются как незапланированные */
export function lessonsToday(students: Student[], date = new Date()): Slot[] {
  const key = iso(date);
  const slots = lessonsForDate(students, date);
  const seen = new Set(slots.map((s) => s.student.id));
  const unscheduled: Slot[] = students
    .filter(
      (s) =>
        studentWeekdays(s).length === 0 &&
        !seen.has(s.id) &&
        !movedFrom(s, key) &&
        !movedTo(s, key) &&
        startedBy(s, date),
    )
    .map((s) => ({
      student: s,
      date: key,
      time: s.time,
      status: statusOn(s, key),
      durationMin: lessonDuration(s),
    }));
  return [...slots, ...unscheduled].sort((a, b) => a.time.localeCompare(b.time));
}

/** Отметить урок: проведён / не пришёл / отменён, либо снять отметку */
export function setLessonStatus(
  s: Student,
  date: string,
  status: LessonStatus | null,
  now = new Date(),
): Student {
  const marks = { ...(s.marks ?? {}) };
  const completedLessons = { ...(s.completedLessons ?? {}) };
  if (status === "done") {
    delete marks[date];
    completedLessons[date] ??= money(s.price);
    return { ...s, marks, completedLessons, done: date === iso(now), doneDate: date };
  }
  delete completedLessons[date];
  if (status) marks[date] = { status };
  else delete marks[date];
  const isToday = date === iso(now);
  return {
    ...s,
    marks,
    completedLessons,
    done: isToday ? false : s.done,
    doneDate: isToday ? date : s.doneDate,
  };
}

/** Перенести урок с даты на дату (с необязательным новым временем) */
export function moveLesson(s: Student, from: string, to: string, time?: string): Student {
  if (!from || !to || from === to) return s;
  const moves = { ...(s.moves ?? {}) };
  // если на исходную дату уже пришёл перенос — снимаем его
  for (const [key, move] of Object.entries(moves)) if (move.to === from) delete moves[key];
  moves[from] = { to, time };
  return { ...s, moves };
}

/** Отменить перенос урока с исходной даты */
export function undoMove(s: Student, from: string): Student {
  const moves = { ...(s.moves ?? {}) };
  delete moves[from];
  return { ...s, moves };
}

/** Прошло ли время урока сегодня */
export function lessonTimePassed(time: string, now = new Date()): boolean {
  const [h, m] = (time || "00:00").split(":").map(Number);
  return now.getHours() * 60 + now.getMinutes() >= (h || 0) * 60 + (m || 0);
}

/** Сумма дохода за период (плановая) */
export function rangeIncome(students: Student[], from: Date, to: Date): number {
  return sumMoney(
    eachDay(from, to).flatMap((d) =>
      lessonsForDate(students, d)
        .filter((slot) => slot.status !== "canceled" && slot.status !== "absent")
        .map((slot) => money(slot.student.price)),
    ),
  );
}

export function rangeCount(students: Student[], from: Date, to: Date): number {
  return eachDay(from, to).reduce(
    (sum, d) =>
      sum + lessonsForDate(students, d).filter((slot) => slot.status !== "canceled").length,
    0,
  );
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
  return setLessonStatus(s, key, done ? "done" : null, now);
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
    const scheduled = lessonsForDate(students, d);
    const scheduledIds = new Set(scheduled.map((slot) => slot.student.id));
    // подтверждённые уроки вне обычного расписания тоже попадают в график
    const extra = students.filter(
      (s) =>
        !scheduledIds.has(s.id) &&
        (s.completedLessons?.[key] != null || (key === today && doneIds.has(s.id))),
    );
    const entries: SeriesEntry[] = [
      ...scheduled.map((slot) => {
        const confirmed = slot.student.completedLessons?.[key];
        const attended =
          slot.status !== "canceled" &&
          slot.status !== "absent" &&
          key <= today &&
          (confirmed != null ||
            (key === today && doneIds.has(slot.student.id)) ||
            slot.status === "done");
        return {
          id: slot.student.id,
          name: slot.student.name,
          time: slot.time,
          level: slot.student.level,
          count: 1,
          amount: money(confirmed ?? slot.student.price),
          attended,
          status: slot.status,
          durationMin: slot.durationMin,
        };
      }),
      ...extra.map((s) => ({
        id: s.id,
        name: s.name,
        time: s.time,
        level: s.level,
        count: 1,
        amount: money(s.completedLessons?.[key] ?? s.price),
        attended: true,
        status: statusOn(s, key),
        durationMin: lessonDuration(s),
      })),
    ];
    const attendedCount = entries.filter((e) => e.attended).length;
    const planned = entries.filter((e) => e.status !== "canceled");
    return {
      label: String(d.getDate()),
      date: key,
      income: sumMoney(entries.filter((e) => e.attended).map((e) => e.amount)),
      attendance: planned.length ? Math.round((attendedCount / planned.length) * 100) : 0,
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
  /** Заменить весь список (демо-данные, импорт) */
  replaceStudents: (next: Student[]) => void;
  /** Отметить урок на дату: проведён / не пришёл / отменён / снять отметку */
  markLesson: (studentId: string, date: string, status: LessonStatus | null) => void;
  /** Перенести урок с даты на дату */
  moveStudentLesson: (studentId: string, from: string, to: string, time?: string) => void;
  /** Отменить перенос */
  undoStudentMove: (studentId: string, from: string) => void;
  /** Добавить платёж (полный или частичный) */
  payStudent: (
    studentId: string,
    amount: number,
    extra?: Partial<Pick<Payment, "due" | "method" | "note">> & { date?: string },
  ) => void;
  /** Удалить платёж из истории */
  deletePayment: (studentId: string, paymentId: string) => void;
  /** Уроки на сегодня */
  lessons: Slot[];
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
          durationMin: DEFAULT_DURATION,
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

  const replaceStudents = useCallback(
    (next: Student[]) => {
      setStudents(persist(next));
    },
    [persist],
  );

  /** Изменение одного ученика без общих правил updateStudent */
  const patchStudent = useCallback(
    (id: string, patch: (s: Student) => Student) => {
      setStudents((prev) => persist(prev.map((s) => (s.id === id ? patch(s) : s))));
    },
    [persist],
  );

  const markLesson = useCallback(
    (studentId: string, date: string, status: LessonStatus | null) => {
      patchStudent(studentId, (s) => setLessonStatus(s, date, status));
    },
    [patchStudent],
  );

  const moveStudentLesson = useCallback(
    (studentId: string, from: string, to: string, time?: string) => {
      patchStudent(studentId, (s) => moveLesson(s, from, to, time));
    },
    [patchStudent],
  );

  const undoStudentMove = useCallback(
    (studentId: string, from: string) => {
      patchStudent(studentId, (s) => undoMove(s, from));
    },
    [patchStudent],
  );

  const payStudent = useCallback(
    (
      studentId: string,
      amount: number,
      extra?: Partial<Pick<Payment, "due" | "method" | "note">> & { date?: string },
    ) => {
      const when = extra?.date ? new Date(`${extra.date}T12:00:00`) : new Date();
      patchStudent(studentId, (s) =>
        addPayment(s, amount, when, { due: extra?.due, method: extra?.method, note: extra?.note }),
      );
    },
    [patchStudent],
  );

  const deletePayment = useCallback(
    (studentId: string, paymentId: string) => {
      patchStudent(studentId, (s) => removePayment(s, paymentId));
    },
    [patchStudent],
  );

  const value = useMemo<Ctx>(() => {
    const activeStudents = students
      .slice(0, studentLimit)
      .map((s) => ({ ...s, done: s.completedLessons?.[iso(now)] != null }));
    const lessons = lessonsToday(activeStudents, now);
    const doneToday = lessons.filter((l) => l.status === "done");
    const day = sumMoney(
      doneToday.map((l) => l.student.completedLessons?.[iso(now)] ?? l.student.price),
    );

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
      replaceStudents,
      markLesson,
      moveStudentLesson,
      undoStudentMove,
      payStudent,
      deletePayment,
      lessons,
      income: {
        day,
        week: earned(weekFrom, weekTo),
        month: earned(monthFrom, monthTo),
      },
      counts: {
        day: lessons.filter((l) => l.status !== "canceled").length,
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
  }, [
    students,
    studentLimit,
    now,
    settings.weekStart,
    updateStudent,
    addStudent,
    removeStudent,
    replaceStudents,
    markLesson,
    moveStudentLesson,
    undoStudentMove,
    payStudent,
    deletePayment,
  ]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useTutorData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useTutorData must be used within TutorDataProvider");
  return ctx;
}
