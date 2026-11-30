import {
  paymentCycleSummary,
  sumMoney,
  type PaymentCycleSummary,
  type Student,
} from "./tutor-data";

export type FinanceFilter = "all" | "unpaid" | "paid";

export type FinanceSummaryTotals = {
  expected: number;
  paid: number;
  overdueDebt: number;
  totalRemaining: number;
  unpaidCount: number;
  overdueCount: number;
  paidCount: number;
};

export type StudentWithCycle = {
  student: Student;
  cycle: PaymentCycleSummary;
};

/**
 * Computes cent-exact summary totals across active students for the Finances overview cards.
 * Keeps overdue debt (`overdueDebt`) and total remaining (`totalRemaining`) clearly separated.
 */
export function computeFinanceSummary(students: Student[], now = new Date()): FinanceSummaryTotals {
  const summaries = students.map((student) => paymentCycleSummary(student, now));
  let unpaidCount = 0;
  let overdueCount = 0;
  let paidCount = 0;

  for (const cycle of summaries) {
    if (cycle.paid) {
      paidCount += 1;
    } else {
      unpaidCount += 1;
    }
    if (cycle.debt > 0) {
      overdueCount += 1;
    }
  }

  return {
    expected: sumMoney(summaries.map((c) => c.expected)),
    paid: sumMoney(summaries.map((c) => c.paidInCycle)),
    overdueDebt: sumMoney(summaries.map((c) => c.debt)),
    totalRemaining: sumMoney(summaries.map((c) => c.remaining)),
    unpaidCount,
    overdueCount,
    paidCount,
  };
}

/**
 * Filters students by search query and payment status filter (`all` | `unpaid` | `paid`).
 * In `unpaid` view, overdue debtors appear first sorted by overdue debt descending.
 */
export function filterAndSortFinanceStudents(
  students: Student[],
  opts: {
    query: string;
    filter: FinanceFilter;
    now?: Date;
  },
): StudentWithCycle[] {
  const now = opts.now ?? new Date();
  const q = opts.query.trim().toLowerCase();

  const items: StudentWithCycle[] = students
    .filter((student) => !q || student.name.toLowerCase().includes(q))
    .map((student) => ({
      student,
      cycle: paymentCycleSummary(student, now),
    }))
    .filter(({ cycle }) => {
      if (opts.filter === "unpaid") return !cycle.paid;
      if (opts.filter === "paid") return cycle.paid;
      return true;
    });

  if (opts.filter === "unpaid") {
    items.sort((a, b) => {
      if (b.cycle.debt !== a.cycle.debt) return b.cycle.debt - a.cycle.debt;
      if (b.cycle.daysOverdue !== a.cycle.daysOverdue) {
        return b.cycle.daysOverdue - a.cycle.daysOverdue;
      }
      return b.cycle.remaining - a.cycle.remaining;
    });
  }

  return items;
}
