import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useAuth } from "./auth";
import { useSettings } from "./app-settings";
import {
  findLegacyBrowserData,
  mergeStudentLists,
  shouldPushLocalOverRemote,
} from "./browser-migration";
import { clearCalendarNotes, syncCalendarNotesFromCloud } from "./calendar-notes";
import { accountCacheKey } from "./cloud-state-values";
import { CLOUD_SYNC_REQUEST_EVENT, notifyCloudSynced } from "./sync-events";
import { useSubscription } from "./subscription";
import type { StudentFile } from "./file-storage";
import { normalizeDurationMin, studentTimeForWeekday } from "./lesson-time";

export type { StudentFile };

export type RescheduledLesson = {
  toDate: string;
  toTime: string;
};

export type PaymentRecord = {
  id: string;
  date: string;
  amount: number;
  note?: string;
  cycleDue?: string;
};

export type Student = {
  id: string;
  name: string;
  age: number;
  level: string;
  price: number;
  time: string;
  /** Длительность урока в минутах (по умолчанию 60) */
  durationMin?: number;
  /** Индивидуальное время начала по дням недели (0=Вс .. 6=Сб) */
  dayTimes?: Record<number, string>;
  note: string;
  homework: string;
  /** ISO дата, когда задано домашнее задание */
  homeworkDate?: string;
  /** Материалы: учебник, ссылки и т.д. */
  materials?: string;
  /** Telegram username (@name) или номер телефона для напоминаний */
  telegram?: string;
  submitted: boolean;
  done: boolean;
  doneDate?: string;
  /** Confirmed lesson amounts, keyed by local calendar date. */
  completedLessons?: Record<string, number>;
  /** Per-date cancelled occurrences, keyed by local calendar date. */
  cancelledDates?: Record<string, boolean>;
  /** Per-date rescheduled occurrences, keyed by original local calendar date. */
  rescheduledLessons?: Record<string, RescheduledLesson>;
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
  /** История платежей (включая частичные оплаты) */
  paymentHistory?: PaymentRecord[];
  /** Сумма, сохранённая за текущий период после очистки списка истории */
  cyclePaidCarry?: { cycleDue: string; amount: number };
  /** ISO дата начала занятий */
  since?: string;
  /** Прикрепленные файлы учебников, электронных книг и методичек */
  files?: StudentFile[];
  /** Персональный токен ссылки-кабинета ученика/родителя */
  portalToken?: string;
  /** Доступ по ссылке-кабинету (по умолчанию true при наличии токена) */
  portalEnabled?: boolean;
};

export type ScheduledStudent = Student & {
  rescheduledFrom?: string;
};

export type LessonException = {
  student: Student;
  type: "cancelled" | "moved";
  origTime: string;
  toDate?: string;
  toTime?: string;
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

/** Разница в календарных днях между двумя ISO датами (to - from) */
export function daysBetweenIso(fromIso: string, toIso: string): number {
  const a = fromIso.slice(0, 10).split("-").map(Number);
  const b = toIso.slice(0, 10).split("-").map(Number);
  if (a.length !== 3 || b.length !== 3) return 0;
  const utcA = Date.UTC(a[0], a[1] - 1, a[2]);
  const utcB = Date.UTC(b[0], b[1] - 1, b[2]);
  if (!Number.isFinite(utcA) || !Number.isFinite(utcB)) return 0;
  return Math.round((utcB - utcA) / 86_400_000);
}

/** Дата следующей оплаты (в следующем месячном цикле или заданная вручную репетитором) */
export function nextPaymentDate(s: Student, now = new Date()): string | null {
  const due = currentDueDate(s, now);
  if (s.nextPayDue) {
    if (!due || s.nextPayDue > due) return s.nextPayDue;
    return addMonthsToIso(due, 1);
  }
  if (!due || !s.payDue) return null;
  return addMonthsToIso(due, 1);
}

/** Оплачено в текущем биллинговом цикле (учитывает частичные оплаты и отметку полной оплаты) */
export function paidForCycle(s: Student, now = new Date()): number {
  const expected = paymentAmount(s);
  const due = currentDueDate(s, now);
  const recorded = sumMoney(
    (s.paymentHistory ?? []).filter((p) => (due ? p.cycleDue === due : false)).map((p) => p.amount),
  );
  const carried = due && s.cyclePaidCarry?.cycleDue === due ? money(s.cyclePaidCarry.amount) : 0;
  const cycleTotal = sumMoney([recorded, carried]);
  if (s.nextPayDue && s.paidUntil && iso(now) < s.nextPayDue) {
    return Math.max(expected, cycleTotal);
  }
  if (due && s.paidUntil === due) {
    return Math.max(expected, cycleTotal);
  }
  return cycleTotal;
}

/** Остаток к оплате в текущем цикле */
export function remainingPayment(s: Student, now = new Date()): number {
  const expectedCents = Math.round(money(paymentAmount(s)) * 100);
  const paidCents = Math.round(money(paidForCycle(s, now)) * 100);
  return Math.max(0, expectedCents - paidCents) / 100;
}

/** Оплачен ли текущий месяц / период */
export function isPaymentPaid(s: Student, now = new Date()): boolean {
  if (s.nextPayDue && s.paidUntil) {
    const today = iso(now);
    if (today < s.nextPayDue) return true;
  }
  const due = currentDueDate(s, now);
  if (due && s.paidUntil === due) return true;
  const expected = paymentAmount(s);
  return expected > 0 && paidForCycle(s, now) >= expected;
}

/** Дата оплаты прошла, а платежа нет */
export function isPaymentOverdue(s: Student, now = new Date()): boolean {
  if (s.nextPayDue && s.paidUntil) {
    const today = iso(now);
    if (today < s.nextPayDue) return false;
    return s.nextPayDue < today;
  }
  const due = currentDueDate(s, now);
  if (!due) return false;
  return !isPaymentPaid(s, now) && due < iso(now);
}

/** Долг ученика: остаток просроченного платежа */
export function studentDebt(s: Student, now = new Date()): number {
  return isPaymentOverdue(s, now) ? remainingPayment(s, now) : 0;
}

export type PaymentStatus =
  "paid" | "partial" | "overdue" | "due_today" | "upcoming" | "unconfigured";

export type PaymentCycleSummary = {
  expected: number;
  paidInCycle: number;
  remaining: number;
  debt: number;
  totalPaidAllTime: number;
  progressPct: number;
  dueDate: string | null;
  nextDate: string | null;
  daysUntilNext: number | null;
  daysUntilDue: number | null;
  daysOverdue: number;
  paid: boolean;
  overdue: boolean;
  partial: boolean;
  status: PaymentStatus;
};

/** Сводка по текущему периоду оплаты ученика (прогресс, остаток дней до следующей оплаты и долг) */
export function paymentCycleSummary(s: Student, now = new Date()): PaymentCycleSummary {
  const today = iso(now);
  const expected = paymentAmount(s);
  const dueDate = currentDueDate(s, now);
  const nextDate = nextPaymentDate(s, now);
  const paid = isPaymentPaid(s, now);
  const overdue = isPaymentOverdue(s, now);
  const paidInCycle = paidForCycle(s, now);
  const remaining = remainingPayment(s, now);
  const debt = studentDebt(s, now);
  const totalPaidAllTime = sumMoney((s.paymentHistory ?? []).map((p) => p.amount));
  const partial = !paid && paidInCycle > 0;
  const progressPct = paid
    ? 100
    : expected > 0
      ? Math.min(100, Math.max(0, Math.round((paidInCycle / expected) * 100)))
      : 0;

  const daysUntilNext = nextDate ? daysBetweenIso(today, nextDate) : null;
  const daysUntilDue = dueDate && !paid && dueDate > today ? daysBetweenIso(today, dueDate) : null;
  const overdueAnchor =
    s.nextPayDue && s.paidUntil && s.nextPayDue < today ? s.nextPayDue : dueDate;
  const daysOverdue =
    overdue && overdueAnchor ? Math.max(0, daysBetweenIso(overdueAnchor, today)) : 0;

  let status: PaymentStatus;
  if (paid) status = "paid";
  else if (partial) status = "partial";
  else if (overdue) status = "overdue";
  else if (dueDate === today) status = "due_today";
  else if (dueDate) status = "upcoming";
  else status = "unconfigured";

  return {
    expected,
    paidInCycle,
    remaining,
    debt,
    totalPaidAllTime,
    progressPct,
    dueDate,
    nextDate,
    daysUntilNext,
    daysUntilDue,
    daysOverdue,
    paid,
    overdue,
    partial,
    status,
  };
}

/** Патч обновления даты оплаты с сохранением текущих платежей периода */
export function buildPayDuePatch(s: Student, newDue: string, now = new Date()): Partial<Student> {
  if (!newDue) return { payDue: "" };
  const oldCycleDue = currentDueDate(s, now);
  const defaultOldNext = s.payDue ? addMonthsToIso(s.payDue, 1) : "";
  const newCycleDue = currentDueDate({ ...s, payDue: newDue }, now) ?? newDue;
  const cycleEnd = addMonthsToIso(newCycleDue, 1);
  const nextPayDue =
    !s.nextPayDue || s.nextPayDue === defaultOldNext || s.nextPayDue <= newCycleDue
      ? cycleEnd
      : s.nextPayDue;

  let paymentHistory = s.paymentHistory;
  if (oldCycleDue && oldCycleDue !== newCycleDue && paymentHistory?.length) {
    paymentHistory = paymentHistory.map((p) =>
      p.cycleDue === oldCycleDue && p.date >= newCycleDue && p.date < cycleEnd
        ? { ...p, cycleDue: newCycleDue }
        : p,
    );
  }

  const cyclePaidCarry =
    oldCycleDue && oldCycleDue !== newCycleDue && s.cyclePaidCarry?.cycleDue === oldCycleDue
      ? { ...s.cyclePaidCarry, cycleDue: newCycleDue }
      : s.cyclePaidCarry;

  const carried = cyclePaidCarry?.cycleDue === newCycleDue ? money(cyclePaidCarry.amount) : 0;
  const cycleTotal = sumMoney([
    ...(paymentHistory ?? []).filter((p) => p.cycleDue === newCycleDue).map((p) => p.amount),
    carried,
  ]);
  const expected = paymentAmount(s);
  let paidUntil = s.paidUntil;
  if (expected > 0 && cycleTotal >= expected) {
    paidUntil = newCycleDue;
  } else if (
    oldCycleDue &&
    s.paidUntil === oldCycleDue &&
    !(paymentHistory ?? []).some((p) => p.cycleDue === newCycleDue) &&
    carried <= 0
  ) {
    paidUntil = newCycleDue;
  } else if (s.paidUntil === oldCycleDue) {
    paidUntil = undefined;
  }

  return {
    payDue: newDue,
    nextPayDue,
    paymentHistory,
    cyclePaidCarry,
    paidUntil,
  };
}

/** Патч обновления ежемесячной суммы с пересчётом статуса оплаты текущего периода */
export function buildPayAmountPatch(
  s: Student,
  newAmount: number | undefined,
  now = new Date(),
): Partial<Student> {
  const today = iso(now);
  const payDue = !s.payDue && newAmount != null ? today : s.payDue;
  const nextPayDue = !s.nextPayDue && payDue ? addMonthsToIso(payDue, 1) : s.nextPayDue;
  const draft: Student = { ...s, payAmount: newAmount, payDue, nextPayDue };
  const due = currentDueDate(draft, now);
  const expected = paymentAmount(draft);
  const recorded = sumMoney([
    ...(draft.paymentHistory ?? [])
      .filter((p) => (due ? p.cycleDue === due : false))
      .map((p) => p.amount),
    due && draft.cyclePaidCarry?.cycleDue === due ? money(draft.cyclePaidCarry.amount) : 0,
  ]);

  let paidUntil = draft.paidUntil;
  if (due && recorded > 0) {
    paidUntil = expected > 0 && recorded >= expected ? due : undefined;
  }

  return {
    payAmount: newAmount,
    ...(payDue !== s.payDue ? { payDue } : {}),
    ...(nextPayDue !== s.nextPayDue ? { nextPayDue } : {}),
    paidUntil,
  };
}

export function recordPayment(
  s: Student,
  amount: number,
  dateStr?: string,
  note?: string,
  now = new Date(),
): Student {
  const amt = money(amount);
  if (amt <= 0) return s;
  const payDate = dateStr?.slice(0, 10) || iso(now);
  const payDue = s.payDue || payDate;
  const baseStudent: Student = { ...s, payDue };
  const cycleDue = currentDueDate(baseStudent, now) ?? payDue;
  const defaultNext = addMonthsToIso(cycleDue, 1);
  const nextPayDue = s.nextPayDue && s.nextPayDue > cycleDue ? s.nextPayDue : defaultNext;
  const entry: PaymentRecord = {
    id: `p${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: payDate,
    amount: amt,
    note: note?.trim() || undefined,
    cycleDue,
  };
  const paymentHistory = [entry, ...(s.paymentHistory ?? [])];
  const updated: Student = { ...baseStudent, nextPayDue, paymentHistory };
  const carried =
    updated.cyclePaidCarry?.cycleDue === cycleDue ? money(updated.cyclePaidCarry.amount) : 0;
  const cycleTotal = sumMoney([
    ...paymentHistory.filter((p) => p.cycleDue === cycleDue).map((p) => p.amount),
    carried,
  ]);
  const expected = paymentAmount(updated);
  if (expected > 0 && cycleTotal >= expected) {
    updated.paidUntil = cycleDue;
  }
  return updated;
}

export function updatePaymentRecord(
  s: Student,
  paymentId: string,
  patch: { amount?: number; date?: string; note?: string },
  now = new Date(),
): Student {
  const existing = (s.paymentHistory ?? []).find((p) => p.id === paymentId);
  if (!existing) return s;

  const nextAmount = patch.amount !== undefined ? money(patch.amount) : existing.amount;
  if (nextAmount <= 0) return s;

  const cleanDate = patch.date?.trim().slice(0, 10);
  const nextDate = cleanDate && /^\d{4}-\d{2}-\d{2}$/.test(cleanDate) ? cleanDate : existing.date;
  const nextNote = patch.note !== undefined ? patch.note.trim() || undefined : existing.note;

  const paymentHistory = (s.paymentHistory ?? []).map((p) =>
    p.id === paymentId ? { ...p, amount: nextAmount, date: nextDate, note: nextNote } : p,
  );

  const due = currentDueDate(s, now);
  const carried = due && s.cyclePaidCarry?.cycleDue === due ? money(s.cyclePaidCarry.amount) : 0;
  const cycleTotal = sumMoney([
    ...paymentHistory.filter((p) => (due ? p.cycleDue === due : false)).map((p) => p.amount),
    carried,
  ]);
  const expected = paymentAmount(s);

  let paidUntil = s.paidUntil;
  let nextPayDue = s.nextPayDue;
  if (due && expected > 0) {
    if (cycleTotal >= expected) {
      paidUntil = due;
      if (!nextPayDue || nextPayDue <= due) {
        nextPayDue = addMonthsToIso(due, 1);
      }
    } else if (paidUntil === due || (existing.cycleDue && paidUntil === existing.cycleDue)) {
      paidUntil = undefined;
    }
  }

  return {
    ...s,
    paymentHistory,
    paidUntil,
    nextPayDue,
  };
}

export function removePaymentRecord(s: Student, paymentId: string, now = new Date()): Student {
  const existing = (s.paymentHistory ?? []).find((p) => p.id === paymentId);
  if (!existing) return s;

  const due = currentDueDate(s, now);
  const alreadyPaid = isPaymentPaid(s, now);
  const paymentHistory = (s.paymentHistory ?? []).filter((p) => p.id !== paymentId);

  const belongsToActiveCycle = Boolean(
    due && (existing.cycleDue === due || (!existing.cycleDue && existing.date.slice(0, 10) >= due)),
  );

  let cyclePaidCarry = s.cyclePaidCarry;
  if (belongsToActiveCycle && due) {
    const prevCarry = cyclePaidCarry?.cycleDue === due ? money(cyclePaidCarry.amount) : 0;
    cyclePaidCarry = {
      cycleDue: due,
      amount: sumMoney([prevCarry, existing.amount]),
    };
  }

  return {
    ...s,
    paymentHistory,
    cyclePaidCarry,
    paidUntil: alreadyPaid ? (s.paidUntil ?? (due || undefined)) : s.paidUntil,
  };
}

/** Очищает список истории платежей ученика, сохраняя текущую отметку/сумму оплаты за период */
export function clearStudentPaymentHistory(s: Student, now = new Date()): Student {
  const due = currentDueDate(s, now) ?? iso(now);
  const alreadyPaid = isPaymentPaid(s, now);
  const currentPaid = paidForCycle(s, now);

  if (alreadyPaid) {
    return {
      ...s,
      payDue: s.payDue || due,
      paidUntil: s.paidUntil ?? due,
      paymentHistory: [],
      cyclePaidCarry: undefined,
    };
  }

  return {
    ...s,
    ...(currentPaid > 0 ? { payDue: s.payDue || due } : {}),
    paymentHistory: [],
    cyclePaidCarry: currentPaid > 0 ? { cycleDue: due, amount: currentPaid } : undefined,
  };
}

/** Убирает всю оплату за текущий период (чтобы можно было сразу записать заново), сохраняя тариф ученика */
export function resetStudentCurrentPayment(s: Student, now = new Date()): Student {
  const due = currentDueDate(s, now);
  const previousPaidUntil = s.paidUntil;
  const paymentHistory = (s.paymentHistory ?? []).filter((p) => {
    if (due && p.cycleDue === due) return false;
    if (previousPaidUntil && p.cycleDue === previousPaidUntil) return false;
    return true;
  });

  return {
    ...s,
    paid: 0,
    paidUntil: undefined,
    cyclePaidCarry: undefined,
    paymentHistory,
  };
}

export type PaymentHistoryPreset = "all" | "this_month" | "last_month" | "custom";

/** Фильтрует историю платежей одного ученика за выбранный период и считает сумму */
export function filterStudentPayments(
  s: Student,
  preset: PaymentHistoryPreset,
  customFrom = "",
  customTo = "",
  now = new Date(),
): {
  records: PaymentRecord[];
  totalAmount: number;
  fromIso: string | null;
  toIso: string | null;
} {
  const sorted = [...(s.paymentHistory ?? [])].sort((a, b) => b.date.localeCompare(a.date));

  let fromIso: string | null = null;
  let toIso: string | null = null;

  if (preset === "this_month") {
    fromIso = iso(new Date(now.getFullYear(), now.getMonth(), 1));
    toIso = iso(new Date(now.getFullYear(), now.getMonth() + 1, 0));
  } else if (preset === "last_month") {
    fromIso = iso(new Date(now.getFullYear(), now.getMonth() - 1, 1));
    toIso = iso(new Date(now.getFullYear(), now.getMonth(), 0));
  } else if (preset === "custom") {
    const cleanFrom = customFrom.slice(0, 10);
    const cleanTo = customTo.slice(0, 10);
    if (cleanFrom && cleanTo) {
      fromIso = cleanFrom <= cleanTo ? cleanFrom : cleanTo;
      toIso = cleanFrom <= cleanTo ? cleanTo : cleanFrom;
    } else {
      fromIso = cleanFrom || null;
      toIso = cleanTo || null;
    }
  }

  const records = sorted.filter((p) => {
    const d = p.date.slice(0, 10);
    if (fromIso && d < fromIso) return false;
    if (toIso && d > toIso) return false;
    return true;
  });

  return {
    records,
    totalAmount: sumMoney(records.map((r) => r.amount)),
    fromIso,
    toIso,
  };
}

export const NEW_STUDENT_DAYS = 30;

export type SeriesEntry = {
  id: string;
  name: string;
  time: string;
  durationMin?: number;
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

function toDateKey(date: Date | string): string {
  return typeof date === "string" ? date.slice(0, 10) : iso(date);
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

/** Уроки, которые приходятся на конкретную дату с учётом переносов и отмен */
export function lessonsOnDate(students: Student[], date: Date): ScheduledStudent[] {
  const key = iso(date);
  const wd = date.getDay();
  const out: ScheduledStudent[] = [];

  for (const s of students) {
    if (s.cancelledDates?.[key]) continue;

    const incoming = Object.entries(s.rescheduledLessons ?? {}).find(
      ([, target]) => target.toDate === key,
    );
    if (incoming) {
      const [fromDate, target] = incoming;
      out.push({
        ...s,
        time: target.toTime || s.time,
        rescheduledFrom: fromDate !== key ? fromDate : undefined,
      });
      continue;
    }

    if (studentWeekdays(s).includes(wd) && startedBy(s, date) && !s.rescheduledLessons?.[key]) {
      const dayTime = studentTimeForWeekday(s, wd);
      out.push(dayTime === s.time ? s : { ...s, time: dayTime });
    }
  }

  return out.sort((a, b) => a.time.localeCompare(b.time));
}

/** Уроки на сегодня; ученики без выбранных дней показываются как незапланированные */
export function lessonsToday(students: Student[], date = new Date()): ScheduledStudent[] {
  const key = iso(date);
  const scheduled = lessonsOnDate(students, date);
  const unscheduled = students.filter(
    (s) =>
      studentWeekdays(s).length === 0 &&
      startedBy(s, date) &&
      !scheduled.some((l) => l.id === s.id) &&
      !s.cancelledDates?.[key] &&
      !s.rescheduledLessons?.[key],
  );
  return [...scheduled, ...unscheduled].sort((a, b) => a.time.localeCompare(b.time));
}

/** Отменённые или перенесённые с выбранной даты уроки */
export function todayLessonExceptions(students: Student[], date = new Date()): LessonException[] {
  const key = iso(date);
  const wd = date.getDay();
  const exceptions: LessonException[] = [];

  for (const s of students) {
    const origTime = studentTimeForWeekday(s, wd);
    const moved = s.rescheduledLessons?.[key];
    if (moved && moved.toDate !== key) {
      exceptions.push({
        student: s,
        type: "moved",
        origTime,
        toDate: moved.toDate,
        toTime: moved.toTime,
      });
      continue;
    }

    const hadRegularOrIncoming =
      (studentWeekdays(s).includes(wd) && startedBy(s, date)) ||
      (studentWeekdays(s).length === 0 && startedBy(s, date)) ||
      Object.values(s.rescheduledLessons ?? {}).some((t) => t.toDate === key);

    if (s.cancelledDates?.[key] && hadRegularOrIncoming) {
      exceptions.push({
        student: s,
        type: "cancelled",
        origTime,
      });
    }
  }

  return exceptions.sort((a, b) => a.origTime.localeCompare(b.origTime));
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

export function setLessonDateDone(
  s: Student,
  dateKey: string,
  done: boolean,
  now = new Date(),
): Student {
  const cleanKey = toDateKey(dateKey);
  if (cleanKey === iso(now)) {
    return recordLesson(s, done, now);
  }
  const completedLessons = { ...s.completedLessons };
  if (done) completedLessons[cleanKey] ??= money(s.price);
  else delete completedLessons[cleanKey];
  return {
    ...s,
    done: s.doneDate === cleanKey ? done : s.done,
    completedLessons,
  };
}

export function cancelLesson(s: Student, date: Date | string = new Date()): Student {
  const key = toDateKey(date);
  const completedLessons = { ...s.completedLessons };
  delete completedLessons[key];
  const cancelledDates = { ...s.cancelledDates, [key]: true };
  return {
    ...s,
    done: s.doneDate === key ? false : s.done,
    completedLessons,
    cancelledDates,
  };
}

export function rescheduleLesson(
  s: Student,
  fromDate: Date | string,
  toDate: string,
  toTime: string,
): Student {
  const fromKey = toDateKey(fromDate);
  const fromParsed = new Date(`${fromKey}T12:00:00`);
  const baseTime = Number.isFinite(fromParsed.getTime())
    ? studentTimeForWeekday(s, fromParsed.getDay())
    : s.time;
  const nextTime = toTime.trim() || baseTime;
  const completedLessons = { ...s.completedLessons };
  if (fromKey !== toDate) {
    delete completedLessons[fromKey];
  }

  const cancelledDates = { ...s.cancelledDates };
  delete cancelledDates[toDate];

  const rescheduledLessons = { ...s.rescheduledLessons };
  const incoming = Object.entries(rescheduledLessons).find(
    ([, target]) => target.toDate === fromKey,
  );
  if (incoming) {
    const [origFrom] = incoming;
    const origParsed = new Date(`${origFrom}T12:00:00`);
    const origBaseTime = Number.isFinite(origParsed.getTime())
      ? studentTimeForWeekday(s, origParsed.getDay())
      : s.time;
    if (origFrom === toDate && nextTime === origBaseTime) {
      delete rescheduledLessons[origFrom];
    } else {
      rescheduledLessons[origFrom] = { toDate, toTime: nextTime };
    }
  } else if (fromKey === toDate && nextTime === baseTime) {
    delete rescheduledLessons[fromKey];
  } else {
    rescheduledLessons[fromKey] = { toDate, toTime: nextTime };
  }

  return {
    ...s,
    done: fromKey !== toDate && s.doneDate === fromKey ? false : s.done,
    completedLessons,
    cancelledDates,
    rescheduledLessons,
  };
}

export function restoreLesson(s: Student, date: Date | string): Student {
  const key = toDateKey(date);
  const cancelledDates = { ...s.cancelledDates };
  delete cancelledDates[key];

  const rescheduledLessons = { ...s.rescheduledLessons };
  delete rescheduledLessons[key];

  return {
    ...s,
    cancelledDates,
    rescheduledLessons,
  };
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
          !s.cancelledDates?.[key] &&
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
        durationMin: normalizeDurationMin(l.durationMin),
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

export type HourlyWorkloadSlot = {
  hour: number;
  label: string;
  count: number;
  income: number;
  students: { id: string; name: string; time: string; date: string }[];
};

export function buildHourlyWorkload(
  students: Student[],
  from: Date,
  to: Date,
): {
  slots: HourlyWorkloadSlot[];
  totalLessons: number;
  peakHour: HourlyWorkloadSlot | null;
  activeDays: number;
} {
  const byHour = new Map<
    number,
    {
      count: number;
      amounts: number[];
      students: { id: string; name: string; time: string; date: string }[];
    }
  >();
  let totalLessons = 0;
  let activeDays = 0;
  let minHour = 9;
  let maxHour = 20;

  for (const dayDate of eachDay(from, to)) {
    const dayLessons = lessonsOnDate(students, dayDate);
    if (dayLessons.length > 0) activeDays += 1;
    const dateKey = iso(dayDate);
    for (const l of dayLessons) {
      const parsedHour = Number((l.time || "12:00").split(":")[0]);
      const hour =
        Number.isInteger(parsedHour) && parsedHour >= 0 && parsedHour <= 23 ? parsedHour : 12;
      minHour = Math.min(minHour, hour);
      maxHour = Math.max(maxHour, hour);
      const bucket = byHour.get(hour) ?? { count: 0, amounts: [], students: [] };
      bucket.count += 1;
      bucket.amounts.push(l.price);
      bucket.students.push({ id: l.id, name: l.name, time: l.time, date: dateKey });
      byHour.set(hour, bucket);
      totalLessons += 1;
    }
  }

  const slots: HourlyWorkloadSlot[] = [];
  for (let h = minHour; h <= maxHour; h += 1) {
    const bucket = byHour.get(h);
    slots.push({
      hour: h,
      label: `${String(h).padStart(2, "0")}:00`,
      count: bucket?.count ?? 0,
      income: bucket ? sumMoney(bucket.amounts) : 0,
      students: bucket?.students ?? [],
    });
  }

  let peakHour: HourlyWorkloadSlot | null = null;
  for (const slot of slots) {
    if (slot.count > 0 && (!peakHour || slot.count > peakHour.count)) {
      peakHour = slot;
    }
  }

  return { slots, totalLessons, peakHour, activeDays };
}

export type HourlyMatrixCell = {
  weekday: number;
  hour: number;
  count: number;
  income: number;
  students: { id: string; name: string; time: string; date: string }[];
};

export function buildHourlyWorkloadMatrix(
  students: Student[],
  from: Date,
  to: Date,
  weekStart: "mon" | "sun" = "mon",
): {
  hours: number[];
  weekdays: number[];
  cells: Record<string, HourlyMatrixCell>;
  totalLessons: number;
  maxCount: number;
} {
  let minHour = 8;
  let maxHour = 21;
  let totalLessons = 0;
  let maxCount = 0;
  const cells: Record<string, HourlyMatrixCell> = {};

  for (const dayDate of eachDay(from, to)) {
    const wd = dayDate.getDay();
    const dateKey = iso(dayDate);
    for (const l of lessonsOnDate(students, dayDate)) {
      const parsedHour = Number((l.time || "12:00").split(":")[0]);
      const hour =
        Number.isInteger(parsedHour) && parsedHour >= 0 && parsedHour <= 23 ? parsedHour : 12;
      minHour = Math.min(minHour, hour);
      maxHour = Math.max(maxHour, hour);
      const cellKey = `${wd}-${hour}`;
      const existing = cells[cellKey] ?? {
        weekday: wd,
        hour,
        count: 0,
        income: 0,
        students: [],
      };
      existing.count += 1;
      existing.income = sumMoney([existing.income, l.price]);
      existing.students.push({ id: l.id, name: l.name, time: l.time, date: dateKey });
      cells[cellKey] = existing;
      maxCount = Math.max(maxCount, existing.count);
      totalLessons += 1;
    }
  }

  const hours: number[] = [];
  for (let h = minHour; h <= maxHour; h += 1) hours.push(h);
  const weekdays = weekStart === "sun" ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 0];

  return { hours, weekdays, cells, totalLessons, maxCount: Math.max(1, maxCount) };
}

export type FinancialReportRow = {
  id: string;
  name: string;
  lessonsCount: number;
  lessonsIncome: number;
  paymentsReceived: number;
  debt: number;
};

export type FinancialReportPayment = PaymentRecord & {
  studentId: string;
  studentName: string;
};

export function buildFinancialReport(
  students: Student[],
  from: Date,
  to: Date,
  now = new Date(),
): {
  rows: FinancialReportRow[];
  payments: FinancialReportPayment[];
  totalLessons: number;
  totalLessonsIncome: number;
  totalPaymentsReceived: number;
  totalDebt: number;
} {
  const fromKey = iso(from);
  const toKey = iso(to);
  const payments: FinancialReportPayment[] = [];

  const rows: FinancialReportRow[] = students.map((s) => {
    const completedEntries = Object.entries(s.completedLessons ?? {}).filter(
      ([dateKey]) => dateKey >= fromKey && dateKey <= toKey,
    );
    const lessonsCount = completedEntries.length;
    const lessonsIncome = sumMoney(completedEntries.map(([, amount]) => amount));

    const periodPayments = (s.paymentHistory ?? []).filter(
      (p) => p.date >= fromKey && p.date <= toKey,
    );
    periodPayments.forEach((p) => {
      payments.push({ ...p, studentId: s.id, studentName: s.name });
    });

    const paymentsReceived = sumMoney(periodPayments.map((p) => p.amount));
    const debt = studentDebt(s, now);

    return {
      id: s.id,
      name: s.name,
      lessonsCount,
      lessonsIncome,
      paymentsReceived,
      debt,
    };
  });

  payments.sort((a, b) => b.date.localeCompare(a.date));

  return {
    rows,
    payments,
    totalLessons: rows.reduce((sum, r) => sum + r.lessonsCount, 0),
    totalLessonsIncome: sumMoney(rows.map((r) => r.lessonsIncome)),
    totalPaymentsReceived: sumMoney(rows.map((r) => r.paymentsReceived)),
    totalDebt: sumMoney(rows.map((r) => r.debt)),
  };
}

export function createDemoStudents(now = new Date()): Student[] {
  const todayKey = iso(now);
  const yesterdayKey = iso(addDays(now, -1));
  const weekAgoKey = iso(addDays(now, -7));
  const twoWeeksAgoKey = iso(addDays(now, -14));
  const td = now.getDay();

  return [
    {
      id: "demo-1",
      name: "Алина Коваль",
      age: 15,
      level: "English B2",
      price: 550,
      time: "11:00",
      note: "Подготовка к IELTS Speaking, сильный словарный запас.",
      homework: "Эссе на тему технологий (150 слов) + юнит 6",
      homeworkDate: todayKey,
      materials: "English File Upper-Intermediate",
      telegram: "@alina_koval",
      submitted: true,
      done: false,
      weekdays: [...new Set([td, (td + 2) % 7])].sort((a, b) => a - b),
      completedLessons: { [yesterdayKey]: 550 },
      doneDate: yesterdayKey,
      payDue: yesterdayKey,
      payAmount: 4400,
      nextPayDue: addMonthsToIso(yesterdayKey, 1),
      paymentHistory: [
        {
          id: "demo-p1",
          date: yesterdayKey,
          amount: 2200,
          note: "Предоплата 50%",
          cycleDue: yesterdayKey,
        },
      ],
      since: twoWeeksAgoKey,
    },
    {
      id: "demo-2",
      name: "Максим Бойко",
      age: 12,
      level: "Математика · 6 кл.",
      price: 450,
      time: "16:30",
      note: "Хорошо решает дроби, нужно подтянуть задачи на проценты.",
      homework: "Задачи №14–18 со стр. 42",
      homeworkDate: todayKey,
      materials: "Сборник задач Мерзляк",
      telegram: "+380671112233",
      submitted: false,
      done: false,
      weekdays: [...new Set([td, (td + 3) % 7])].sort((a, b) => a - b),
      completedLessons: { [yesterdayKey]: 450 },
      doneDate: yesterdayKey,
      payDue: twoWeeksAgoKey,
      payAmount: 3600,
      paidUntil: twoWeeksAgoKey,
      nextPayDue: addMonthsToIso(twoWeeksAgoKey, 1),
      paymentHistory: [
        {
          id: "demo-p2",
          date: twoWeeksAgoKey,
          amount: 3600,
          note: "Оплата за месяц",
          cycleDue: twoWeeksAgoKey,
        },
      ],
      since: twoWeeksAgoKey,
    },
    {
      id: "demo-3",
      name: "София Мельник",
      age: 17,
      level: "Подготовка к экзамену",
      price: 600,
      time: "18:30",
      note: "Интенсив 2 раза в неделю.",
      homework: "Вариант №4 — разбор ошибок",
      homeworkDate: yesterdayKey,
      materials: "Авторский конспект и тесты",
      telegram: "@sofia_prep",
      submitted: false,
      done: false,
      weekdays: [...new Set([(td + 1) % 7, (td + 4) % 7])].sort((a, b) => a - b),
      payDue: weekAgoKey,
      payAmount: 4800,
      nextPayDue: addMonthsToIso(weekAgoKey, 1),
      paymentHistory: [],
      since: twoWeeksAgoKey,
    },
  ];
}

const DEMO_STUDENT_IDS = new Set(["demo-1", "demo-2", "demo-3"]);

export function stripDemoStudents(list: Student[]): Student[] {
  return list.filter((s) => !DEMO_STUDENT_IDS.has(s.id));
}

export function clearStudentFinances(s: Student): Student {
  return {
    ...s,
    price: 0,
    paid: 0,
    done: false,
    doneDate: undefined,
    completedLessons: undefined,
    payDue: undefined,
    payAmount: undefined,
    paidUntil: undefined,
    nextPayDue: undefined,
    paymentHistory: [],
    cyclePaidCarry: undefined,
  };
}

export function studentsStorageKey(userId: string | null | undefined): string {
  return accountCacheKey(STORAGE_KEY, userId ?? null);
}

export function loadScopedStudents(raw: string | null, todayKey: string): Student[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as Student[]).map((s) => {
      const migrated = s.done && !s.doneDate ? recordLesson(s, true) : s;
      return { ...migrated, done: migrated.completedLessons?.[todayKey] != null };
    });
  } catch {
    return [];
  }
}

export type QuickStudentDraft = {
  name: string;
  level: string;
  price: number;
  time: string;
  weekdays: number[];
};

type Ctx = {
  students: Student[];
  activeStudents: Student[];
  now: Date;
  updateStudent: (id: string, patch: Partial<Student>) => void;
  setLessonCompletedForDate: (id: string, dateKey: string, done: boolean) => void;
  addStudent: () => void;
  addStudentWithDetails: (draft: QuickStudentDraft) => void;
  removeStudent: (id: string) => void;
  cancelLessonForDate: (id: string, date?: Date | string) => void;
  rescheduleLessonForDate: (
    id: string,
    fromDate: Date | string,
    toDate: string,
    toTime: string,
  ) => void;
  restoreLessonForDate: (id: string, date: Date | string) => void;
  markPassedLessonsDone: (date?: Date) => number;
  addPaymentForStudent: (id: string, amount: number, date?: string, note?: string) => void;
  updatePaymentForStudent: (
    id: string,
    paymentId: string,
    patch: { amount?: number; date?: string; note?: string },
  ) => void;
  removePaymentForStudent: (id: string, paymentId: string) => void;
  clearStudentHistoryForStudent: (id: string) => void;
  resetStudentPayment: (id: string) => void;
  clearAllFinances: () => void;
  clearAllStudents: () => void;
  seedDemoStudents: () => void;
  syncNow: () => Promise<boolean>;
  /** Уроки на сегодня */
  lessons: ScheduledStudent[];
  todayExceptions: LessonException[];
  income: { day: number; week: number; month: number };
  counts: { day: number; week: number; month: number };
  studentStats: { total: number; fresh: number; regular: number; newShare: number };
};

const DataContext = createContext<Ctx | null>(null);

export function TutorDataProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [students, setStudents] = useState<Student[]>(DEFAULT_STUDENTS);
  const { settings, t } = useSettings();
  const { studentLimit } = useSubscription();
  const [now, setNow] = useState(() => new Date());
  const userId = user?.id ?? null;
  const userEmail = user?.email ?? null;
  const scopedKey = studentsStorageKey(userId);
  const scopedKeyRef = useRef(scopedKey);
  const userIdRef = useRef<string | null>(userId);
  const pendingWriteRef = useRef<Promise<void>>(Promise.resolve());
  const mutationVersionRef = useRef(0);
  const studentsRef = useRef<Student[]>(students);
  studentsRef.current = students;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const pushStudentsToCloud = useCallback((id: string, list: Student[]) => {
    const json = JSON.parse(JSON.stringify(list)) as Json;
    pendingWriteRef.current = pendingWriteRef.current
      .catch(() => undefined)
      .then(async () => {
        try {
          const { error } = await supabase.from("user_data").upsert(
            {
              user_id: id,
              key: STORAGE_KEY,
              value: json,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id,key" },
          );
          if (!error) {
            notifyCloudSynced(STORAGE_KEY);
          }
        } catch {
          /* ignore offline write error */
        }
      });
    return pendingWriteRef.current;
  }, []);

  const syncFromCloud = useCallback(async (): Promise<boolean> => {
    const activeId = userIdRef.current;
    const activeKey = scopedKeyRef.current;
    if (!activeId) return false;
    const startVersion = mutationVersionRef.current;
    try {
      await pendingWriteRef.current.catch(() => undefined);
      if (userIdRef.current !== activeId || mutationVersionRef.current !== startVersion) {
        return false;
      }

      const { data, error } = await supabase
        .from("user_data")
        .select("value")
        .eq("user_id", activeId)
        .eq("key", STORAGE_KEY)
        .maybeSingle();

      if (userIdRef.current !== activeId || mutationVersionRef.current !== startVersion) {
        return false;
      }
      if (error) return false;

      const migratedFlagKey = `digital-tutor.migrated-students.${activeId}`;
      const alreadyMigrated = window.localStorage.getItem(migratedFlagKey) === "true";
      const legacy = !alreadyMigrated
        ? findLegacyBrowserData(window.localStorage, userEmail, activeId)
        : null;

      const remoteVal = data ? (data as { value: Json }).value : null;
      const currentLocal = studentsRef.current;

      if (shouldPushLocalOverRemote(currentLocal, remoteVal)) {
        const mergedLocal = legacy?.students.length
          ? mergeStudentLists(currentLocal, legacy.students)
          : currentLocal;
        if (mergedLocal.length !== currentLocal.length) {
          setStudents(mergedLocal);
          try {
            window.localStorage.setItem(activeKey, JSON.stringify(mergedLocal));
          } catch {
            /* ignore */
          }
        }
        if (legacy) {
          try {
            window.localStorage.setItem(migratedFlagKey, "true");
          } catch {
            /* ignore */
          }
        }
        await pushStudentsToCloud(activeId, mergedLocal);
        void syncCalendarNotesFromCloud(activeId);
        return true;
      }

      if (Array.isArray(remoteVal)) {
        const hydratedRemote = loadScopedStudents(JSON.stringify(remoteVal), iso(new Date()));
        const nextStudents = legacy?.students.length
          ? mergeStudentLists(hydratedRemote, legacy.students)
          : hydratedRemote;
        setStudents(nextStudents);
        try {
          window.localStorage.setItem(activeKey, JSON.stringify(nextStudents));
          if (legacy) window.localStorage.setItem(migratedFlagKey, "true");
        } catch {
          /* ignore */
        }
        if (legacy?.students.length && nextStudents.length > hydratedRemote.length) {
          await pushStudentsToCloud(activeId, nextStudents);
        } else {
          notifyCloudSynced(STORAGE_KEY);
        }
        void syncCalendarNotesFromCloud(activeId);
        return true;
      }

      if (legacy?.students.length) {
        setStudents(legacy.students);
        try {
          window.localStorage.setItem(activeKey, JSON.stringify(legacy.students));
          window.localStorage.setItem(migratedFlagKey, "true");
        } catch {
          /* ignore */
        }
        await pushStudentsToCloud(activeId, legacy.students);
      }

      void syncCalendarNotesFromCloud(activeId);
      return true;
    } catch {
      return false;
    }
  }, [userEmail, pushStudentsToCloud]);

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    scopedKeyRef.current = scopedKey;
    userIdRef.current = userId;

    // Remove legacy unscoped keys so prior accounts never leak into scoped caches
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem("tutorflow.calendar");
      window.localStorage.removeItem("digital-tutor.demo-cleared.v1");
    } catch {
      /* ignore */
    }

    if (!userId) {
      setStudents(DEFAULT_STUDENTS);
      return;
    }

    let localStudents: Student[] = DEFAULT_STUDENTS;
    try {
      const raw = window.localStorage.getItem(scopedKey);
      localStudents = loadScopedStudents(raw, iso(new Date()));
      const migratedFlagKey = `digital-tutor.migrated-students.${userId}`;
      if (localStudents.length === 0 && window.localStorage.getItem(migratedFlagKey) !== "true") {
        const legacy = findLegacyBrowserData(window.localStorage, userEmail, userId);
        if (legacy?.students.length) {
          localStudents = loadScopedStudents(JSON.stringify(legacy.students), iso(new Date()));
        }
      }
    } catch {
      localStudents = DEFAULT_STUDENTS;
    }
    setStudents(localStudents);
    studentsRef.current = localStudents;

    void syncFromCloud();

    const onFocusOrVisible = () => {
      if (!active || document.visibilityState === "hidden") return;
      void syncFromCloud();
    };
    const onOnline = () => {
      if (!active) return;
      void syncFromCloud();
    };
    const onSyncReq = () => {
      if (!active) return;
      void syncFromCloud();
    };

    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    window.addEventListener("online", onOnline);
    window.addEventListener(CLOUD_SYNC_REQUEST_EVENT, onSyncReq);

    return () => {
      active = false;
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      window.removeEventListener("online", onOnline);
      window.removeEventListener(CLOUD_SYNC_REQUEST_EVENT, onSyncReq);
    };
  }, [authLoading, userId, userEmail, scopedKey, syncFromCloud]);

  const persist = useCallback(
    (next: Student[]) => {
      const id = userIdRef.current;
      if (!id) return next;
      mutationVersionRef.current += 1;
      try {
        window.localStorage.setItem(scopedKeyRef.current, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      void pushStudentsToCloud(id, next);
      return next;
    },
    [pushStudentsToCloud],
  );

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

  const setLessonCompletedForDate = useCallback(
    (id: string, dateKey: string, done: boolean) => {
      const refNow = new Date();
      setStudents((prev) =>
        persist(prev.map((s) => (s.id === id ? setLessonDateDone(s, dateKey, done, refNow) : s))),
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
          name: t("new_student"),
          age: 0,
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
  }, [persist, t]);

  const addStudentWithDetails = useCallback(
    (draft: QuickStudentDraft) => {
      const todayKey = iso(new Date());
      setStudents((prev) =>
        persist([
          ...prev,
          {
            id: `s${Date.now()}`,
            name: draft.name.trim() || t("new_student"),
            age: 0,
            level: draft.level.trim(),
            price: money(draft.price),
            time: draft.time.trim() || "12:00",
            note: "",
            homework: "",
            materials: "",
            submitted: false,
            done: false,
            weekdays: [
              ...new Set(draft.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
            ],
            paid: 0,
            since: todayKey,
          },
        ]),
      );
    },
    [persist, t],
  );

  const removeStudent = useCallback(
    (id: string) => {
      setStudents((prev) => persist(prev.filter((s) => s.id !== id)));
    },
    [persist],
  );

  const cancelLessonForDate = useCallback(
    (id: string, date: Date | string = new Date()) => {
      setStudents((prev) => persist(prev.map((s) => (s.id === id ? cancelLesson(s, date) : s))));
    },
    [persist],
  );

  const rescheduleLessonForDate = useCallback(
    (id: string, fromDate: Date | string, toDate: string, toTime: string) => {
      setStudents((prev) =>
        persist(prev.map((s) => (s.id === id ? rescheduleLesson(s, fromDate, toDate, toTime) : s))),
      );
    },
    [persist],
  );

  const restoreLessonForDate = useCallback(
    (id: string, date: Date | string) => {
      setStudents((prev) => persist(prev.map((s) => (s.id === id ? restoreLesson(s, date) : s))));
    },
    [persist],
  );

  const markPassedLessonsDone = useCallback(
    (targetDate = new Date()) => {
      const key = iso(targetDate);
      const currentActive = students
        .slice(0, studentLimit)
        .map((s) => ({ ...s, done: s.completedLessons?.[key] != null }));
      const eligibleIds = new Set(
        lessonsToday(currentActive, targetDate)
          .filter((l) => !l.done && lessonTimePassed(l.time, targetDate))
          .map((l) => l.id),
      );
      if (eligibleIds.size === 0) return 0;
      setStudents((prev) =>
        persist(prev.map((s) => (eligibleIds.has(s.id) ? recordLesson(s, true, targetDate) : s))),
      );
      return eligibleIds.size;
    },
    [students, studentLimit, persist],
  );

  const addPaymentForStudent = useCallback(
    (id: string, amount: number, date?: string, note?: string) => {
      const refNow = new Date();
      setStudents((prev) =>
        persist(prev.map((s) => (s.id === id ? recordPayment(s, amount, date, note, refNow) : s))),
      );
    },
    [persist],
  );

  const updatePaymentForStudent = useCallback(
    (id: string, paymentId: string, patch: { amount?: number; date?: string; note?: string }) => {
      const refNow = new Date();
      setStudents((prev) =>
        persist(
          prev.map((s) => (s.id === id ? updatePaymentRecord(s, paymentId, patch, refNow) : s)),
        ),
      );
    },
    [persist],
  );

  const removePaymentForStudent = useCallback(
    (id: string, paymentId: string) => {
      const refNow = new Date();
      setStudents((prev) =>
        persist(prev.map((s) => (s.id === id ? removePaymentRecord(s, paymentId, refNow) : s))),
      );
    },
    [persist],
  );

  const clearStudentHistoryForStudent = useCallback(
    (id: string) => {
      const refNow = new Date();
      setStudents((prev) =>
        persist(prev.map((s) => (s.id === id ? clearStudentPaymentHistory(s, refNow) : s))),
      );
    },
    [persist],
  );

  const resetStudentPayment = useCallback(
    (id: string) => {
      const refNow = new Date();
      setStudents((prev) =>
        persist(prev.map((s) => (s.id === id ? resetStudentCurrentPayment(s, refNow) : s))),
      );
    },
    [persist],
  );

  const clearAllFinances = useCallback(() => {
    setStudents((prev) => persist(prev.map(clearStudentFinances)));
  }, [persist]);

  const clearAllStudents = useCallback(() => {
    setStudents(persist([]));
    clearCalendarNotes(userIdRef.current);
    try {
      window.localStorage.removeItem("tutorflow.notifications.fired");
    } catch {
      /* ignore */
    }
  }, [persist]);

  const seedDemoStudents = useCallback(() => {
    setStudents((prev) => (prev.length > 0 ? prev : persist(createDemoStudents(new Date()))));
  }, [persist]);

  const value = useMemo<Ctx>(() => {
    const activeStudents = students
      .slice(0, studentLimit)
      .map((s) => ({ ...s, done: s.completedLessons?.[iso(now)] != null }));
    const lessons = lessonsToday(activeStudents, now);
    const todayExceptions = todayLessonExceptions(activeStudents, now);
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
      setLessonCompletedForDate,
      addStudent,
      addStudentWithDetails,
      removeStudent,
      cancelLessonForDate,
      rescheduleLessonForDate,
      restoreLessonForDate,
      markPassedLessonsDone,
      addPaymentForStudent,
      updatePaymentForStudent,
      removePaymentForStudent,
      clearStudentHistoryForStudent,
      resetStudentPayment,
      clearAllFinances,
      clearAllStudents,
      seedDemoStudents,
      syncNow: syncFromCloud,
      lessons,
      todayExceptions,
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
  }, [
    students,
    studentLimit,
    now,
    settings.weekStart,
    updateStudent,
    setLessonCompletedForDate,
    addStudent,
    addStudentWithDetails,
    removeStudent,
    cancelLessonForDate,
    rescheduleLessonForDate,
    restoreLessonForDate,
    markPassedLessonsDone,
    addPaymentForStudent,
    updatePaymentForStudent,
    removePaymentForStudent,
    clearStudentHistoryForStudent,
    resetStudentPayment,
    clearAllFinances,
    clearAllStudents,
    seedDemoStudents,
    syncFromCloud,
  ]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useTutorData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useTutorData must be used within TutorDataProvider");
  return ctx;
}
