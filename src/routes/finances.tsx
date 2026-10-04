import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CircleDollarSign, Lock, Search, TrendingUp, WalletCards } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { CURRENCY_SYMBOL, useSettings } from "@/lib/app-settings";
import { useSubscription } from "@/lib/subscription";
import {
  currentDueDate,
  isPaymentOverdue,
  isPaymentPaid,
  paymentAmount,
  rangeIncome,
  studentDebt,
  useTutorData,
} from "@/lib/tutor-data";

export const Route = createFileRoute("/finances")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Финансы репетитора — Digital Tutor" },
      {
        name: "description",
        content: "Оплаты учеников, задолженность и расчётный доход репетитора.",
      },
      { property: "og:title", content: "Финансы репетитора — Digital Tutor" },
      { property: "og:description", content: "Оплаты, долги и расчётная прибыль в одном месте." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FinancesPage,
});

const inputClass =
  "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-accent";

function FinancesPage() {
  const { t, settings, update } = useSettings();
  const { students, updateStudent } = useTutorData();
  const { studentLimit } = useSubscription();
  const [query, setQuery] = useState("");
  const activeStudents = students.slice(0, studentLimit);
  const q = query.trim().toLowerCase();
  const visibleStudents = q
    ? activeStudents.filter((student) => student.name.toLowerCase().startsWith(q))
    : activeStudents;
  const cur = CURRENCY_SYMBOL[settings.currency];

  useEffect(() => {
    if (!settings.autoPaid) return;
    const markOverdue = () => {
      activeStudents.forEach((student) => {
        if (!isPaymentOverdue(student)) return;
        const due = currentDueDate(student);
        if (due) updateStudent(student.id, { paidUntil: due });
      });
    };
    markOverdue();
    const intervalId = window.setInterval(markOverdue, 60_000);
    return () => window.clearInterval(intervalId);
  }, [activeStudents, settings.autoPaid, updateStudent]);

  const summary = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return {
      expected: activeStudents.reduce((sum, student) => sum + paymentAmount(student), 0),
      paid: activeStudents.reduce(
        (sum, student) => sum + (isPaymentPaid(student, now) ? paymentAmount(student) : 0),
        0,
      ),
      debt: activeStudents.reduce((sum, student) => sum + studentDebt(student, now), 0),
      projected: rangeIncome(activeStudents, monthStart, monthEnd),
    };
  }, [activeStudents]);

  const cards = [
    { label: t("finance_expected"), value: summary.expected, icon: WalletCards },
    { label: t("finance_paid"), value: summary.paid, icon: Check },
    { label: t("finance_debt"), value: summary.debt, icon: CircleDollarSign, danger: summary.debt > 0 },
    { label: t("finance_projected"), value: summary.projected, icon: TrendingUp },
  ];

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-3xl font-extrabold sm:text-4xl">
          {t("finance_title")}
        </h1>
        <p className="animate-rise mt-2 text-sm text-muted-foreground">{t("finance_sub")}</p>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card, index) => (
            <div
              key={card.label}
              className="animate-rise rounded-2xl bg-surface p-5 ring-1 ring-border"
              style={{ animationDelay: `${0.08 * (index + 1)}s` }}
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                <card.icon className="size-4 text-accent" />
                {card.label}
              </div>
              <div className={`mt-3 font-display text-2xl font-bold ${card.danger ? "text-destructive" : ""}`}>
                {card.value.toLocaleString("uk-UA")} {cur}
              </div>
            </div>
          ))}
        </section>

        <section className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">{t("pay_title")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("finance_payments_hint")}</p>
            </div>
            <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
              {t("auto_paid")}
              <Button
                type="button"
                role="switch"
                aria-checked={settings.autoPaid}
                onClick={() => update({ autoPaid: !settings.autoPaid })}
                variant="ghost"
                className={`relative h-5 w-10 rounded-full p-0 ${settings.autoPaid ? "bg-accent" : "bg-border"}`}
              >
                <span
                  className={`absolute left-0.5 top-0.5 size-4 rounded-full bg-background transition-transform ${
                    settings.autoPaid ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </Button>
            </label>
          </div>

          <div className="relative mt-5 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("finance_search")}
              className="w-full rounded-full border border-border bg-background/60 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-accent"
            />
          </div>

          <ul className="mt-6 divide-y divide-border/60">
            {visibleStudents.map((student) => {
              const due = currentDueDate(student);
              const paid = isPaymentPaid(student);
              const overdue = isPaymentOverdue(student);
              return (
                <li key={student.id} className={`${settings.compact ? "py-3" : "py-5"} first:pt-0 last:pb-0`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-semibold">{student.name}</span>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className={`text-xs font-semibold ${overdue ? "text-destructive" : paid ? "text-accent" : "text-muted-foreground"}`}>
                        {!due
                          ? t("pay_none")
                          : paid
                            ? t("pay_paid")
                            : `${overdue ? t("pay_overdue") : t("pay_wait")} · ${paymentAmount(student).toLocaleString("uk-UA")} ${cur}`}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant={paid ? "secondary" : "outline"}
                        disabled={!due}
                        onClick={() => updateStudent(student.id, { paidUntil: paid ? undefined : (due ?? undefined) })}
                        className={paid ? "text-accent" : "text-muted-foreground"}
                      >
                        <Check />
                        {paid ? t("pay_paid") : t("pay_mark")}
                      </Button>
                    </span>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
                    <input
                      type="date"
                      aria-label={t("pay_due")}
                      className={inputClass}
                      value={student.payDue ?? ""}
                      onChange={(event) => updateStudent(student.id, { payDue: event.target.value || undefined })}
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      aria-label={t("pay_amount")}
                      placeholder={`${t("pay_amount")} (${cur})`}
                      className={inputClass}
                      value={!student.payAmount ? "" : String(student.payAmount)}
                      onChange={(event) => updateStudent(student.id, { payAmount: Number(event.target.value) || undefined })}
                    />
                  </div>
                  {due ? <p className="mt-1 text-[11px] text-muted-foreground">{t("pay_next")}: {due}</p> : null}
                </li>
              );
            })}
          </ul>

          {activeStudents.length === 0 ? (
            <p className="mt-6 text-sm text-muted-foreground">{t("finance_empty")}</p>
          ) : null}
          {students.length > studentLimit ? (
            <Button asChild variant="outline" className="mt-6">
              <Link to="/premium">
                <Lock /> {t("finance_locked")}
              </Link>
            </Button>
          ) : null}
        </section>
      </main>
    </div>
  );
}