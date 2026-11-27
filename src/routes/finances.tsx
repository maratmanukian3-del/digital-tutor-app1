import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  CircleDollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  Lock,
  Search,
  Send,
  Wallet,
  WalletCards,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { PaymentHistoryDialog } from "@/components/PaymentHistoryDialog";
import { Button } from "@/components/ui/button";
import { DatePickerField, formatIsoToDisplay } from "@/components/ui/date-picker";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { buildFinancialReportHtml, downloadHtmlFile } from "@/lib/calendar-export";
import { downloadCsvFile } from "@/lib/csv-export";
import { buildTelegramUrl, formatReminderTemplate } from "@/lib/reminders";
import { useSubscription } from "@/lib/subscription";
import {
  addDays,
  addMonthsToIso,
  buildFinancialReport,
  currentDueDate,
  defaultMonthlyAmount,
  isPaymentOverdue,
  isPaymentPaid,
  iso,
  paidForCycle,
  paymentAmount,
  remainingPayment,
  startOfWeek,
  studentDebt,
  studentWeekdays,
  sumMoney,
  useTutorData,
  type Student,
} from "@/lib/tutor-data";

export const Route = createFileRoute("/finances")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { tab?: "payments" | "report" } => ({
    tab: search.tab === "report" ? "report" : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Финансы репетитора — Digital Tutor" },
      {
        name: "description",
        content:
          "Ожидаемые ежемесячные платежи учеников, отмеченные оплаты, частичные платежи и финансовые отчёты.",
      },
      { property: "og:title", content: "Финансы репетитора — Digital Tutor" },
      {
        property: "og:description",
        content: "Ожидается за месяц, уже оплачено, частичные оплаты и отчёты по периодам.",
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
  const {
    students,
    activeStudents,
    now,
    updateStudent,
    addPaymentForStudent,
    removePaymentForStudent,
  } = useTutorData();
  const { studentLimit, isPremium } = useSubscription();
  const search = Route.useSearch();
  const [activeTab, setActiveTab] = useState<"payments" | "report">(
    search.tab === "report" ? "report" : "payments",
  );
  useEffect(() => {
    if (search.tab === "report") setActiveTab("report");
  }, [search.tab]);
  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [historyStudentId, setHistoryStudentId] = useState<string | null>(null);

  const [reportPreset, setReportPreset] = useState<"month" | "week" | "custom">("month");
  const [customFrom, setCustomFrom] = useState(() =>
    iso(new Date(now.getFullYear(), now.getMonth(), 1)),
  );
  const [customTo, setCustomTo] = useState(() => iso(now));

  const q = query.trim().toLowerCase();
  const visibleStudents = q
    ? activeStudents.filter((student) => student.name.toLowerCase().startsWith(q))
    : activeStudents;
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const historyStudent = activeStudents.find((s) => s.id === historyStudentId) ?? null;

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
      paid: sumMoney(activeStudents.map((student) => paidForCycle(student, now))),
      debt: sumMoney(activeStudents.map((student) => studentDebt(student, now))),
    };
  }, [activeStudents, now]);

  const { reportFrom, reportTo, reportPeriodLabel } = useMemo(() => {
    if (reportPreset === "week") {
      const f = startOfWeek(now, settings.weekStart);
      const tt = addDays(f, 6);
      return {
        reportFrom: f,
        reportTo: tt,
        reportPeriodLabel: `${formatIsoToDisplay(iso(f))} – ${formatIsoToDisplay(iso(tt))}`,
      };
    }
    if (reportPreset === "custom") {
      const fDate = customFrom
        ? new Date(`${customFrom}T00:00:00`)
        : new Date(now.getFullYear(), now.getMonth(), 1);
      const tDate = customTo ? new Date(`${customTo}T00:00:00`) : now;
      const validFrom = Number.isFinite(fDate.getTime()) ? fDate : now;
      const validTo = Number.isFinite(tDate.getTime()) ? tDate : now;
      const orderedFrom = validFrom <= validTo ? validFrom : validTo;
      const orderedTo = validFrom <= validTo ? validTo : validFrom;
      return {
        reportFrom: orderedFrom,
        reportTo: orderedTo,
        reportPeriodLabel: `${formatIsoToDisplay(iso(orderedFrom))} – ${formatIsoToDisplay(iso(orderedTo))}`,
      };
    }
    const f = new Date(now.getFullYear(), now.getMonth(), 1);
    const tt = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return {
      reportFrom: f,
      reportTo: tt,
      reportPeriodLabel: f.toLocaleDateString(locale, { month: "long", year: "numeric" }),
    };
  }, [reportPreset, customFrom, customTo, now, settings.weekStart, locale]);

  const report = useMemo(
    () => buildFinancialReport(activeStudents, reportFrom, reportTo, now),
    [activeStudents, reportFrom, reportTo, now],
  );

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

  const handleExportCsv = () => {
    const headers = [
      t("fin_csv_col_student"),
      t("rep_lessons"),
      `${t("rep_earned")} (${cur})`,
      `${t("rep_received")} (${cur})`,
      `${t("rep_debt")} (${cur})`,
    ];
    const rows: Array<Array<string | number>> = report.rows.map((r) => [
      r.name,
      r.lessonsCount,
      r.lessonsIncome,
      r.paymentsReceived,
      r.debt,
    ]);
    rows.push([
      t("fin_csv_total"),
      report.totalLessons,
      report.totalLessonsIncome,
      report.totalPaymentsReceived,
      report.totalDebt,
    ]);
    downloadCsvFile(`digital-tutor-report-${iso(reportFrom)}-${iso(reportTo)}.csv`, headers, rows);
    toast.success(t("fin_csv_exported"));
  };

  const handleExportHtml = () => {
    const html = buildFinancialReportHtml({
      title: `${t("rep_title")} — Digital Tutor`,
      periodLabel: reportPeriodLabel,
      cur,
      labels: {
        lessons: t("rep_lessons"),
        earned: t("rep_earned"),
        received: t("rep_received"),
        debt: t("rep_debt"),
        student: t("fin_csv_col_student"),
        total: t("rep_total"),
        historyTitle: t("rep_payments_ledger"),
        date: t("pay_date_label"),
        amount: t("pay_amount_partial"),
        note: t("pay_note_label"),
      },
      totals: {
        lessons: report.totalLessons,
        earned: report.totalLessonsIncome,
        received: report.totalPaymentsReceived,
        debt: report.totalDebt,
      },
      rows: report.rows,
      payments: report.payments,
    });
    downloadHtmlFile(`digital-tutor-report-${iso(reportFrom)}-${iso(reportTo)}.html`, html);
    toast.success(t("rep_html_exported"));
  };

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <main className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-12">
        <div className="animate-rise flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold sm:text-4xl">
              {t("finance_title")}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground sm:mt-2">{t("finance_sub")}</p>
          </div>

          <div
            role="tablist"
            aria-label={t("finance_title")}
            className="inline-flex rounded-full bg-surface p-1 ring-1 ring-border"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "payments"}
              onClick={() => setActiveTab("payments")}
              className={`min-h-9 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "payments"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("fin_tab_payments")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "report"}
              onClick={() => setActiveTab("report")}
              className={`min-h-9 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "report"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("fin_tab_report")}
            </button>
          </div>
        </div>

        {activeTab === "payments" ? (
          <>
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
                  const paidAmt = paidForCycle(student, now);
                  const remaining = remainingPayment(student, now);
                  const isPartial = !paid && paidAmt > 0;
                  const historyCount = student.paymentHistory?.length ?? 0;

                  const defaultAmt = defaultMonthlyAmount(student);
                  const daysCount = studentWeekdays(student).length;
                  const lessonsPerWeek = daysCount > 0 ? daysCount : 1;
                  const effectiveNext =
                    student.nextPayDue || (student.payDue ? addMonthsToIso(student.payDue, 1) : "");

                  const statusLabel = !due
                    ? `${t("pay_none")} · ${amount.toLocaleString(locale)} ${cur}${t("st_per_mo_short")}`
                    : paid
                      ? `${t("pay_paid")} · ${amount.toLocaleString(locale)} ${cur}`
                      : isPartial
                        ? `${t("pay_partial")} · ${paidAmt.toLocaleString(locale)} / ${amount.toLocaleString(locale)} ${cur} · ${t("pay_remaining")}: ${remaining.toLocaleString(locale)} ${cur}`
                        : `${overdue ? t("pay_overdue") : t("pay_wait")} · ${amount.toLocaleString(locale)} ${cur}`;

                  const reminderAmt = remaining > 0 ? remaining : amount;
                  const reminderText = formatReminderTemplate(t("tg_pay_msg"), {
                    name: student.name,
                    amount: reminderAmt.toLocaleString(locale),
                    cur,
                  });
                  const telegramHref = buildTelegramUrl(reminderText, student.telegram);

                  const isExpanded = Boolean(expandedIds[student.id]);

                  return (
                    <li
                      key={student.id}
                      className={`${settings.compact ? "py-3" : "py-4 sm:py-5"} first:pt-0 last:pb-0`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-semibold">
                            {student.name}
                          </span>
                          <span
                            className={`block text-xs font-semibold sm:hidden ${overdue ? "text-destructive" : paid ? "text-accent" : isPartial ? "text-foreground" : "text-muted-foreground"}`}
                          >
                            {statusLabel}
                          </span>
                        </div>
                        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5 sm:shrink-0 sm:gap-2">
                          <span
                            className={`hidden text-xs font-semibold tabular-nums sm:inline ${overdue ? "text-destructive" : paid ? "text-accent" : isPartial ? "text-foreground" : "text-muted-foreground"}`}
                          >
                            {statusLabel}
                          </span>

                          {!paid && reminderAmt > 0 ? (
                            <a
                              href={telegramHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                void navigator.clipboard?.writeText(reminderText);
                              }}
                              aria-label={`${t("tg_remind_pay")}: ${student.name}`}
                              title={t("tg_remind_pay")}
                              className="inline-flex min-h-9 items-center justify-center gap-1 rounded-full border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground sm:min-h-8"
                            >
                              <Send className="size-3.5" />
                              <span className="hidden lg:inline">Telegram</span>
                            </a>
                          ) : null}

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setHistoryStudentId(student.id)}
                            aria-label={`${t("pay_add_payment")}: ${student.name}`}
                            className="min-h-9 gap-1.5 rounded-full px-3 text-xs sm:min-h-8"
                          >
                            <Wallet className="size-3.5 text-accent" />
                            <span>
                              {t("pay_add_payment")}
                              {historyCount > 0 ? ` (${historyCount})` : ""}
                            </span>
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant={paid ? "secondary" : "outline"}
                            onClick={() => {
                              const today = iso(now);
                              if (!paid) {
                                if (amount > 0) {
                                  addPaymentForStudent(
                                    student.id,
                                    remaining > 0 ? remaining : amount,
                                    today,
                                  );
                                } else {
                                  updateStudent(student.id, {
                                    payDue: student.payDue || today,
                                    paidUntil: due ?? today,
                                    nextPayDue: student.nextPayDue || addMonthsToIso(today, 1),
                                  });
                                }
                              } else {
                                updateStudent(student.id, {
                                  paidUntil: undefined,
                                  paymentHistory: due
                                    ? (student.paymentHistory ?? []).filter(
                                        (p) => p.cycleDue !== due,
                                      )
                                    : student.paymentHistory,
                                });
                                toast.success(t("pay_unmarked_toast"));
                              }
                            }}
                            className={`min-h-9 rounded-full px-3 text-xs sm:min-h-8 ${paid ? "text-accent" : "text-muted-foreground"}`}
                          >
                            <Check />
                            {paid ? t("pay_paid") : t("pay_mark")}
                          </Button>
                        </div>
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
          </>
        ) : (
          <section className="animate-rise mt-6 space-y-6 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-8 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold sm:text-xl">{t("rep_title")}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{t("rep_sub")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={activeStudents.length === 0}
                  onClick={handleExportCsv}
                  className="rounded-full text-xs"
                >
                  <FileSpreadsheet className="mr-1.5 size-3.5" />
                  {t("rep_export_csv")}
                </Button>
                <Button
                  type="button"
                  disabled={activeStudents.length === 0}
                  onClick={handleExportHtml}
                  className="rounded-full bg-accent text-xs font-semibold text-accent-foreground hover:opacity-90"
                >
                  <Download className="mr-1.5 size-3.5" />
                  {t("rep_export_html")}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-full bg-background/60 p-1 ring-1 ring-border">
                {(["month", "week", "custom"] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReportPreset(preset)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      reportPreset === preset
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t(`rep_${preset}`)}
                  </button>
                ))}
              </div>
              <span className="text-xs font-semibold capitalize text-muted-foreground">
                {reportPeriodLabel}
              </span>
            </div>

            {reportPreset === "custom" ? (
              <div className="grid max-w-md gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("rep_from")}
                  </label>
                  <DatePickerField
                    ariaLabel={t("rep_from")}
                    placeholder={t("dp_placeholder")}
                    value={customFrom}
                    onChange={(val) => setCustomFrom(val)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {t("rep_to")}
                  </label>
                  <DatePickerField
                    ariaLabel={t("rep_to")}
                    placeholder={t("dp_placeholder")}
                    value={customTo}
                    onChange={(val) => setCustomTo(val)}
                  />
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
              <div className="rounded-xl border border-border/60 bg-background/40 p-3.5">
                <div className="text-[11px] font-medium text-muted-foreground">
                  {t("rep_lessons")}
                </div>
                <div className="mt-1 font-display text-lg font-bold tabular-nums">
                  {report.totalLessons}
                </div>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/40 p-3.5">
                <div className="text-[11px] font-medium text-muted-foreground">
                  {t("rep_earned")}
                </div>
                <div className="mt-1 font-display text-lg font-bold tabular-nums">
                  {report.totalLessonsIncome.toLocaleString(locale)} {cur}
                </div>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/40 p-3.5">
                <div className="text-[11px] font-medium text-muted-foreground">
                  {t("rep_received")}
                </div>
                <div className="mt-1 font-display text-lg font-bold tabular-nums text-accent">
                  {report.totalPaymentsReceived.toLocaleString(locale)} {cur}
                </div>
              </div>
              <div className="rounded-xl border border-border/60 bg-background/40 p-3.5">
                <div className="text-[11px] font-medium text-muted-foreground">{t("rep_debt")}</div>
                <div
                  className={`mt-1 font-display text-lg font-bold tabular-nums ${
                    report.totalDebt > 0 ? "text-destructive" : ""
                  }`}
                >
                  {report.totalDebt.toLocaleString(locale)} {cur}
                </div>
              </div>
            </div>

            {report.rows.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-sm text-muted-foreground">
                {t("rep_empty")}
              </p>
            ) : (
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <FileText className="size-3.5 text-accent" />
                  {t("rep_breakdown")}
                </h3>
                <div className="overflow-x-auto rounded-xl border border-border/60">
                  <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
                    <thead className="border-b border-border/60 bg-background/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-4 py-3 font-semibold">{t("fin_csv_col_student")}</th>
                        <th className="px-4 py-3 text-right font-semibold">{t("rep_lessons")}</th>
                        <th className="px-4 py-3 text-right font-semibold">{t("rep_earned")}</th>
                        <th className="px-4 py-3 text-right font-semibold">{t("rep_received")}</th>
                        <th className="px-4 py-3 text-right font-semibold">{t("rep_debt")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {report.rows.map((row) => (
                        <tr key={row.id} className="hover:bg-background/30">
                          <td className="px-4 py-3 font-semibold">{row.name}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{row.lessonsCount}</td>
                          <td className="px-4 py-3 text-right tabular-nums">
                            {row.lessonsIncome.toLocaleString(locale)} {cur}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums text-accent">
                            {row.paymentsReceived.toLocaleString(locale)} {cur}
                          </td>
                          <td
                            className={`px-4 py-3 text-right tabular-nums ${
                              row.debt > 0
                                ? "font-semibold text-destructive"
                                : "text-muted-foreground"
                            }`}
                          >
                            {row.debt.toLocaleString(locale)} {cur}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-border bg-background/50 font-bold">
                      <tr>
                        <td className="px-4 py-3">{t("rep_total")}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{report.totalLessons}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {report.totalLessonsIncome.toLocaleString(locale)} {cur}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-accent">
                          {report.totalPaymentsReceived.toLocaleString(locale)} {cur}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {report.totalDebt.toLocaleString(locale)} {cur}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            )}

            <div>
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("rep_payments_ledger")} ({report.payments.length})
              </h3>
              {report.payments.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border/70 px-4 py-4 text-xs text-muted-foreground">
                  {t("pay_history_empty")}
                </p>
              ) : (
                <ul className="divide-y divide-border/60 rounded-xl border border-border/60 bg-background/40 px-4">
                  {report.payments.map((payment) => (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs sm:text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {formatIsoToDisplay(payment.date)}
                        </span>
                        <span className="truncate font-semibold">{payment.studentName}</span>
                        {payment.note ? (
                          <span className="truncate text-muted-foreground">· {payment.note}</span>
                        ) : null}
                      </div>
                      <span className="shrink-0 font-display font-bold tabular-nums text-accent">
                        +{payment.amount.toLocaleString(locale)} {cur}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}
      </main>

      <PaymentHistoryDialog
        student={historyStudent}
        now={now}
        onOpenChange={(open) => !open && setHistoryStudentId(null)}
        onAddPayment={addPaymentForStudent}
        onRemovePayment={removePaymentForStudent}
      />
    </div>
  );
}
