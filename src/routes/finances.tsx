import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  CircleDollarSign,
  Download,
  Lock,
  Search,
  WalletCards,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DatePickerField } from "@/components/ui/date-picker";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { downloadCsvFile } from "@/lib/csv-export";
import { useSubscription } from "@/lib/subscription";
import {
  addMonthsToIso,
  currentDueDate,
  defaultMonthlyAmount,
  isPaymentOverdue,
  isPaymentPaid,
  iso,
  paymentAmount,
  studentDebt,
  studentWeekdays,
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
          "Ожидаемые ежемесячные платежи учеников, отмеченные оплаты и просроченная задолженность репетитора.",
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

function FinancesPage() {
  const { t, settings, update } = useSettings();
  const { students, activeStudents, now, updateStudent } = useTutorData();
  const { studentLimit, isPremium } = useSubscription();
  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const q = query.trim().toLowerCase();
  const visibleStudents = q
    ? activeStudents.filter((student) => student.name.toLowerCase().startsWith(q))
    : activeStudents;
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];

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
    return {
      expected: sumMoney(activeStudents.map(paymentAmount)),
      paid: sumMoney(
        activeStudents.filter((student) => isPaymentPaid(student, now)).map(paymentAmount),
      ),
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
      <main className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-12">
        <div className="animate-rise flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold sm:text-4xl">
              {t("finance_title")}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground sm:mt-2">{t("finance_sub")}</p>
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={activeStudents.length === 0}
            onClick={() => {
              const headers = [
                t("fin_csv_col_student"),
                t("fin_csv_col_status"),
                t("fin_csv_col_month").replace("{cur}", cur),
                t("fin_csv_col_debt").replace("{cur}", cur),
                t("fin_csv_col_due"),
                t("fin_csv_col_next"),
                t("fin_csv_col_price").replace("{cur}", cur),
              ];
              const rows: Array<Array<string | number>> = activeStudents.map((student) => {
                const due = currentDueDate(student, now);
                const paid = isPaymentPaid(student, now);
                const overdue = isPaymentOverdue(student, now);
                const amount = paymentAmount(student);
                const debt = studentDebt(student, now);
                const effectiveNext =
                  student.nextPayDue || (student.payDue ? addMonthsToIso(student.payDue, 1) : "");
                const status = !due
                  ? t("pay_none")
                  : paid
                    ? t("pay_paid")
                    : overdue
                      ? t("pay_overdue")
                      : t("pay_wait");
                return [
                  student.name,
                  status,
                  amount,
                  debt,
                  student.payDue ?? "",
                  effectiveNext,
                  student.price || 0,
                ];
              });
              rows.push([
                t("fin_csv_total"),
                `${t("fin_csv_paid_prefix")}: ${summary.paid} ${cur}`,
                summary.expected,
                summary.debt,
                "",
                "",
                "",
              ]);
              const dateStamp = new Date().toISOString().slice(0, 10);
              downloadCsvFile(`digital-tutor-finances-${dateStamp}.csv`, headers, rows);
              toast.success(t("fin_csv_exported"));
            }}
            className="rounded-full"
          >
            <Download className="mr-2 size-3.5" />
            {t("export_csv")}
          </Button>
        </div>

        <section className="mt-6 grid grid-cols-3 gap-2 sm:mt-8 sm:gap-4">
          {cards.map((card, index) => (
            <div
              key={card.label}
              className="animate-rise min-w-0 rounded-2xl bg-surface p-3 ring-1 ring-border sm:p-5"
              style={{ animationDelay: `${0.04 * (index + 1)}s` }}
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold text-muted-foreground sm:gap-2 sm:text-xs">
                <card.icon className="size-3.5 shrink-0 text-accent sm:size-4" />
                <span className="line-clamp-2 leading-tight sm:truncate">{card.label}</span>
              </div>
              <div
                className={`mt-1.5 font-display text-base font-bold tabular-nums sm:mt-3 sm:text-2xl ${card.danger ? "text-destructive" : ""}`}
              >
                {card.value.toLocaleString(locale)} {cur}
              </div>
            </div>
          ))}
        </section>

        <section className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">{t("pay_title")}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{t("finance_payments_hint")}</p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                {!isPremium ? <Lock className="size-3.5 text-accent" /> : null}
                {t("auto_paid")}
                {isPremium ? (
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
                ) : (
                  <Button asChild variant="outline" size="sm" className="h-7 px-2.5 text-xs">
                    <Link to="/premium">Premium</Link>
                  </Button>
                )}
              </label>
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
              const overdue = isPaymentOverdue(student, now);
              const amount = paymentAmount(student);
              const defaultAmt = defaultMonthlyAmount(student);
              const daysCount = studentWeekdays(student).length;
              const lessonsPerWeek = daysCount > 0 ? daysCount : 1;
              const effectiveNext =
                student.nextPayDue || (student.payDue ? addMonthsToIso(student.payDue, 1) : "");

              const isExpanded = Boolean(expandedIds[student.id]);

              return (
                <li
                  key={student.id}
                  className={`${settings.compact ? "py-3" : "py-4 sm:py-5"} first:pt-0 last:pb-0`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{student.name}</span>
                      <span
                        className={`block text-xs font-semibold sm:hidden ${overdue ? "text-destructive" : paid ? "text-accent" : "text-muted-foreground"}`}
                      >
                        {!due
                          ? `${t("pay_none")} · ${amount.toLocaleString(locale)} ${cur}${t("st_per_mo_short")}`
                          : paid
                            ? `${t("pay_paid")} · ${amount.toLocaleString(locale)} ${cur}`
                            : `${overdue ? t("pay_overdue") : t("pay_wait")} · ${amount.toLocaleString(locale)} ${cur}`}
                      </span>
                    </div>
                    <span className="flex shrink-0 flex-wrap items-center gap-2">
                      <span
                        className={`hidden text-xs font-semibold sm:inline ${overdue ? "text-destructive" : paid ? "text-accent" : "text-muted-foreground"}`}
                      >
                        {!due
                          ? `${t("pay_none")} · ${amount.toLocaleString(locale)} ${cur}${t("st_per_mo_short")}`
                          : paid
                            ? `${t("pay_paid")} · ${amount.toLocaleString(locale)} ${cur}`
                            : `${overdue ? t("pay_overdue") : t("pay_wait")} · ${amount.toLocaleString(locale)} ${cur}`}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant={paid ? "secondary" : "outline"}
                        onClick={() => {
                          const today = iso(now);
                          if (!student.payDue) {
                            updateStudent(student.id, {
                              payDue: today,
                              paidUntil: today,
                              nextPayDue: student.nextPayDue || addMonthsToIso(today, 1),
                            });
                          } else {
                            updateStudent(student.id, {
                              paidUntil: paid ? undefined : (due ?? today),
                            });
                          }
                        }}
                        className={`min-h-9 sm:min-h-0 ${paid ? "text-accent" : "text-muted-foreground"}`}
                      >
                        <Check />
                        {paid ? t("pay_paid") : t("pay_mark")}
                      </Button>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedIds((prev) => ({ ...prev, [student.id]: !prev[student.id] }))
                    }
                    aria-expanded={isExpanded}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg px-1 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground sm:hidden"
                  >
                    <ChevronDown
                      className={`size-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                    />
                    {isExpanded ? t("mob_hide") : t("mob_pay_edit")}
                    {due && !isExpanded ? (
                      <span className="ml-1 font-normal text-muted-foreground/80">· {due}</span>
                    ) : null}
                  </button>

                  <div
                    className={`${isExpanded ? "grid" : "hidden sm:grid"} mt-3 gap-3 sm:grid-cols-3`}
                  >
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t("pay_due")}
                      </label>
                      <DatePickerField
                        ariaLabel={t("pay_due")}
                        placeholder={t("dp_placeholder")}
                        value={student.payDue ?? ""}
                        onChange={(newDue) => {
                          const patch: Partial<Student> = { payDue: newDue };
                          if (newDue && !student.nextPayDue) {
                            patch.nextPayDue = addMonthsToIso(newDue, 1);
                          }
                          updateStudent(student.id, patch);
                        }}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t("pay_amount")} ({cur})
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.5"
                        aria-label={t("pay_amount")}
                        placeholder={`${defaultAmt} ${cur} (${t("fin_auto_ph").replace("{n}", String(lessonsPerWeek))})`}
                        className={inputClass}
                        value={student.payAmount == null ? "" : String(student.payAmount)}
                        onChange={(event) => {
                          const val = event.target.value;
                          const num = val === "" ? undefined : Math.max(0, Number(val));
                          const patch: Partial<Student> = { payAmount: num };
                          if (!student.payDue && val !== "") {
                            const today = iso(now);
                            patch.payDue = today;
                            if (!student.nextPayDue) {
                              patch.nextPayDue = addMonthsToIso(today, 1);
                            }
                          }
                          updateStudent(student.id, patch);
                        }}
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t("pay_next")}
                      </label>
                      <DatePickerField
                        ariaLabel={t("pay_next")}
                        placeholder={t("dp_placeholder")}
                        value={effectiveNext}
                        onChange={(newNext) => {
                          updateStudent(student.id, { nextPayDue: newNext });
                        }}
                      />
                    </div>
                  </div>

                  {!student.payDue && student.payAmount == null ? (
                    <p
                      className={`${isExpanded ? "block" : "hidden sm:block"} mt-2 text-[11px] text-muted-foreground`}
                    >
                      {t("fin_auto_calc")
                        .replace("{n}", String(lessonsPerWeek))
                        .replace("{price}", String(student.price || 0))
                        .replaceAll("{cur}", cur)
                        .replace("{total}", String(defaultAmt))}
                    </p>
                  ) : null}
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
