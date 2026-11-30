import { describe, test } from "node:test";
import assert from "node:assert/strict";
import type { Language } from "./app-settings";
import { financeCopy } from "./finance-copy";
import { computeFinanceSummary, filterAndSortFinanceStudents } from "./finance-view";
import {
  clearStudentFinances,
  createDemoStudents,
  recordPayment,
  stripDemoStudents,
  type Student,
} from "./tutor-data";

const ALL_LANGS: Language[] = ["ru", "uk", "en", "zh", "fr", "es", "de"];

function makeStudent(overrides: Partial<Student> & { id: string; name: string }): Student {
  return {
    age: 14,
    level: "B1",
    price: 500,
    time: "15:00",
    note: "",
    homework: "",
    submitted: false,
    done: false,
    days: [1, 4],
    ...overrides,
  };
}

describe("financeCopy localization", () => {
  test("all 7 languages provide non-empty finance UX copy", () => {
    const ruKeys = Object.keys(financeCopy("ru")) as Array<keyof ReturnType<typeof financeCopy>>;
    for (const lang of ALL_LANGS) {
      const c = financeCopy(lang);
      for (const k of ruKeys) {
        assert.ok(c[k] && c[k].trim().length > 0, `Missing ${lang}.${k}`);
      }
    }
    assert.notEqual(financeCopy("en").payPromptTitle, financeCopy("ru").payPromptTitle);
    assert.notEqual(financeCopy("uk").payPromptTitle, financeCopy("ru").payPromptTitle);
  });
});

describe("finance view KPI totals and debtor filtering", () => {
  const now = new Date(2026, 10, 20, 12, 0, 0); // 2026-11-20

  const debtor = makeStudent({
    id: "s-debt",
    name: "Анна Должник",
    payAmount: 4000,
    payDue: "2026-11-10",
  });

  const partial = makeStudent({
    id: "s-partial",
    name: "Богдан Частичный",
    payAmount: 3000.5,
    payDue: "2026-11-15",
    paymentHistory: [{ id: "p1", date: "2026-11-15", amount: 1000.25, cycleDue: "2026-11-15" }],
  });

  const upcoming = makeStudent({
    id: "s-upcoming",
    name: "Виктор Ожидает",
    payAmount: 2500.25,
    payDue: "2026-11-25",
  });

  const paid = makeStudent({
    id: "s-paid",
    name: "Галина Оплатила",
    payAmount: 3500,
    payDue: "2026-11-05",
    paidUntil: "2026-11-05",
    paymentHistory: [{ id: "p2", date: "2026-11-05", amount: 3500, cycleDue: "2026-11-05" }],
  });

  const list = [upcoming, paid, partial, debtor];

  test("computeFinanceSummary sums expected, paid, overdueDebt, and totalRemaining in exact cents", () => {
    const totals = computeFinanceSummary(list, now);
    assert.equal(totals.expected, 13000.75);
    assert.equal(totals.paid, 4500.25);
    assert.equal(totals.overdueDebt, 6000.25); // 4000 + (3000.5 - 1000.25)
    assert.equal(totals.totalRemaining, 8500.5); // 6000.25 + 2500.25
    assert.equal(totals.unpaidCount, 3);
    assert.equal(totals.overdueCount, 2);
    assert.equal(totals.paidCount, 1);
  });

  test("filterAndSortFinanceStudents isolates unpaid and sorts highest debt first", () => {
    const unpaid = filterAndSortFinanceStudents(list, { query: "", filter: "unpaid", now });
    assert.deepEqual(
      unpaid.map((x) => x.student.id),
      ["s-debt", "s-partial", "s-upcoming"],
    );

    const paidOnly = filterAndSortFinanceStudents(list, { query: "", filter: "paid", now });
    assert.deepEqual(
      paidOnly.map((x) => x.student.id),
      ["s-paid"],
    );

    const searched = filterAndSortFinanceStudents(list, {
      query: "богдан",
      filter: "all",
      now,
    });
    assert.deepEqual(
      searched.map((x) => x.student.id),
      ["s-partial"],
    );
  });

  test("recording a partial payment directly reduces debt and remaining balance", () => {
    const afterPartial = recordPayment(debtor, 1500, "2026-11-20", "", now);
    const afterSummary = computeFinanceSummary([afterPartial], now);
    assert.equal(afterSummary.paid, 1500);
    assert.equal(afterSummary.overdueDebt, 2500);
    assert.equal(afterSummary.totalRemaining, 2500);
    assert.equal(afterSummary.unpaidCount, 1);

    const afterRest = recordPayment(afterPartial, 2500, "2026-11-20", "", now);
    const finalSummary = computeFinanceSummary([afterRest], now);
    assert.equal(finalSummary.paid, 4000);
    assert.equal(finalSummary.overdueDebt, 0);
    assert.equal(finalSummary.totalRemaining, 0);
    assert.equal(finalSummary.paidCount, 1);
  });

  test("stripDemoStudents removes auto-demo entries while preserving real students, and clearStudentFinances zeros all numbers", () => {
    const mixed = [...createDemoStudents(now), debtor];
    const cleaned = stripDemoStudents(mixed);
    assert.deepEqual(
      cleaned.map((s) => s.id),
      ["s-debt"],
    );

    const cleared = mixed.map(clearStudentFinances);
    const emptySummary = computeFinanceSummary(cleared, now);
    assert.equal(emptySummary.expected, 0);
    assert.equal(emptySummary.paid, 0);
    assert.equal(emptySummary.overdueDebt, 0);
    assert.equal(emptySummary.totalRemaining, 0);
    assert.equal(cleared[0].price, 0);
    assert.equal(cleared[0].paymentHistory?.length, 0);
  });
});
