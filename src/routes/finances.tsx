import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  CircleDollarSign,
  FileText,
  Lock,
  Plus,
  Search,
  Trash2,
  WalletCards,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { useSubscription } from "@/lib/subscription";
import {
  currentDueDate,
  isPaymentPaid,
  paymentAmount,
  paymentCredit,
  paymentCycles,
  paymentRecords,
  studentDebt,
  sumMoney,
  useTutorData,
  type Student,
} from "@/lib/tutor-data";

export const Route = createFileRoute("/finances")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Финансы репетитора — Digital Tutor" },
      {
        name: "description",
        content:
          "Платежи учеников, частичные оплаты и история: ожидаемая сумма за месяц, оплачено и задолженность.",
      },
      { property: "og:title", content: "Финансы репетитора — Digital Tutor" },
      {
        property: "og:description",
        content:
          "Ожидается за месяц, уже оплачено и задолженность — три показателя финансов репетитора.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FinancesPage,
});

const inputClass =
  "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-accent";

function PaymentBlock({ student }: { student: Student }) {
  const { t, settings } = useSettings();
  const { payStudent, deletePayment, now } = useTutorData();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");

  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const fmt = (n: number) => `${n.toLocaleString(locale)} ${cur}`;

  const cycles = paymentCycles(student, now);
  const current = cycles.find((c) => c.isCurrent) ?? null;
  const due = paymentAmount(student);
  const paid = current?.paid ?? 0;
  const total = sumMoney(paymentRecords(student).map((p) => p.amount));
  const credit = paymentCredit(student, now);
  const debt = studentDebt(student, now);
  const fullyPaid = isPaymentPaid(student, now);
  const partial = !fullyPaid && paid > 0;

  const submit = () => {
    const value = Number(amount.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) return;
    payStudent(student.id, value, {
      note: note.trim() || undefined,
      due: current?.due,
      date,
    });
    setAmount("");
    setNote("");
    setOpen(false);
  };

  return (
    <div className="mt-3 rounded-xl border border-border/60 bg-background/30 p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="font-semibold">{t("feat_cycle")}:</span>
        <span className="text-muted-foreground">
          {t("feat_partial_paid").replace("{paid}", fmt(paid)).replace("{amount}", fmt(due))}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            fullyPaid
              ? "bg-accent/10 text-accent"
              : partial
                ? "bg-amber-400/10 text-amber-300"
                : "bg-border/40 text-muted-foreground"
          }`}
        >
          {fullyPaid ? t("feat_pay_full") : partial ? t("feat_pay_partial") : t("feat_pay_unpaid")}
        </span>
        {debt > 0 ? (
          <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive">
            {t("finance_debt")}: {fmt(debt)}
          </span>
        ) : null}
        {credit > 0 ? (
          <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent">
            {t("feat_credit")}: {fmt(credit)}
          </span>
        ) : null}
        <span className="ml-auto text-[11px] text-muted-foreground">
          {t("feat_paid_total")}: {fmt(total)}
        </span>
      </div>

      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border/60">
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{ width: `${due > 0 ? Math.min(100, Math.round((paid / due) * 100)) : 0}%` }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={fullyPaid ? "secondary" : "outline"}
          disabled={!due || fullyPaid}
          onClick={() => payStudent(student.id, Math.max(0, due - paid), { due: current?.due })}
          className={fullyPaid ? "text-accent" : ""}
        >
          <Check />
          {t("fin_pay_full_btn")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={() => {
            // при открытии подставляем остаток долга, чтобы не считать вручную
            if (!open && !amount) {
              const rest = Math.max(0, due - paid - credit);
              if (rest > 0) setAmount(String(rest));
            }
            setOpen((v) => !v);
          }}
        >
          <Plus />
          {t("feat_add_payment")}
        </Button>
        <span className="text-[11px] text-muted-foreground">{t("feat_partial_hint")}</span>
      </div>

      {open ? (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
            {t("feat_payment_amount")} ({cur})
            <input
              value={amount}
              inputMode="decimal"
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className={`${inputClass} sm:w-28`}
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] text-muted-foreground">
            {t("feat_payment_date")}
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputClass} sm:w-40`}
            />
          </label>
          <label className="flex min-w-[10rem] flex-1 flex-col gap-1 text-[11px] text-muted-foreground">
            {t("feat_payment_note")}
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={inputClass}
              placeholder="—"
            />
          </label>
          <Button
            type="button"
            size="sm"
            onClick={submit}
            disabled={!Number(amount.replace(",", "."))}
          >
            {t("save")}
          </Button>
        </div>
      ) : null}

      <div className="mt-3">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {t("feat_payment_history")}
        </div>
        {paymentRecords(student).length === 0 ? (
          <p className="mt-1 text-xs text-muted-foreground">{t("feat_no_payments")}</p>
        ) : (
          <ul className="mt-1 space-y-1">
            {paymentRecords(student)
              .slice()
              .reverse()
              .map((payment) => (
                <li
                  key={payment.id}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-surface/60 px-2.5 py-1.5 text-xs"
                >
                  <span className="font-semibold">{fmt(payment.amount)}</span>
                  <span className="text-muted-foreground">
                    {new Date(`${payment.date}T12:00:00`).toLocaleDateString(locale)}
                  </span>
                  {payment.note && payment.note !== "legacy" ? (
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {payment.note}
                    </span>
                  ) : payment.note === "legacy" ? (
                    <span className="text-muted-foreground">{t("pay_paid")}</span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => deletePayment(student.id, payment.id)}
                    aria-label={t("delete")}
                    className="ml-auto rounded-full p-1 text-muted-foreground transition-colors hover:text-destructive"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </li>
              ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function FinancesPage() {
  const { t, settings } = useSettings();
  const { students, activeStudents, now, updateStudent } = useTutorData();
  const { studentLimit } = useSubscription();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const visibleStudents = q
    ? activeStudents.filter((student) => student.name.toLowerCase().startsWith(q))
    : activeStudents;
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const fmt = (n: number) => `${n.toLocaleString(locale)} ${cur}`;

  const summary = useMemo(() => {
    const paid = sumMoney(
      activeStudents.map((student) => {
        const cycle = paymentCycles(student, now).find((c) => c.isCurrent);
        return cycle?.paid ?? 0;
      }),
    );
    return {
      expected: sumMoney(activeStudents.map(paymentAmount)),
      paid,
      debt: sumMoney(activeStudents.map((student) => studentDebt(student, now))),
    };
  }, [activeStudents, now]);

  const cards = [
    { label: t("finance_expected"), value: summary.expected, icon: WalletCards },
    { label: t("finance_paid"), value: summary.paid, icon: Check },
    {
      label: t("finance_debt"),
      value: summary.debt,
      icon: CircleDollarSign,
      danger: summary.debt > 0,
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="animate-rise font-display text-3xl font-extrabold sm:text-4xl">
              {t("finance_title")}
            </h1>
            <p className="animate-rise mt-2 text-sm text-muted-foreground">{t("finance_sub")}</p>
          </div>
          <Link
            to="/report"
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
          >
            <FileText className="size-3.5" />
            {t("feat_open_report")}
          </Link>
        </div>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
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
              <div
                className={`mt-3 font-display text-2xl font-bold ${card.danger ? "text-destructive" : ""}`}
              >
                {fmt(card.value)}
              </div>
            </div>
          ))}
        </section>

        <section className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">{t("pay_title")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("feat_payments_hint")}</p>
            </div>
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
              const due = currentDueDate(student, now);
              const paid = isPaymentPaid(student, now);
              const dueLabel = due
                ? paid
                  ? `${t("pay_paid")} · ${new Date(`${due}T12:00:00`).toLocaleDateString(locale)}`
                  : due < now.toISOString().slice(0, 10)
                    ? `${t("pay_overdue")} · ${new Date(`${due}T12:00:00`).toLocaleDateString(locale)}`
                    : `${t("pay_next")} · ${new Date(`${due}T12:00:00`).toLocaleDateString(locale)}`
                : t("pay_none");
              return (
                <li
                  key={student.id}
                  className={`${settings.compact ? "py-3" : "py-5"} first:pt-0 last:pb-0`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {student.name}
                      {student.demo ? (
                        <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent">
                          demo
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={`text-xs ${
                        !paid && due && due < now.toISOString().slice(0, 10)
                          ? "font-semibold text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      {dueLabel}
                    </span>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
                    <input
                      type="date"
                      aria-label={t("pay_due")}
                      className={inputClass}
                      value={student.payDue ?? ""}
                      onChange={(event) =>
                        updateStudent(student.id, { payDue: event.target.value || undefined })
                      }
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      aria-label={t("pay_amount")}
                      placeholder={`${t("pay_amount")} (${cur})`}
                      className={inputClass}
                      value={student.payAmount == null ? "" : String(student.payAmount)}
                      onChange={(event) =>
                        updateStudent(student.id, {
                          payAmount:
                            event.target.value === ""
                              ? undefined
                              : Math.max(0, Number(event.target.value)),
                        })
                      }
                    />
                  </div>
                  <PaymentBlock student={student} />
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
