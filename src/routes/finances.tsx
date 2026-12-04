import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  History,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Send,
  SlidersHorizontal,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { StudentPaymentHistoryDialog } from "@/components/StudentPaymentHistoryDialog";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { DatePickerField, formatIsoToDisplay } from "@/components/ui/date-picker";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { buildFinancialReportHtml, downloadHtmlFile } from "@/lib/calendar-export";
import { downloadCsvFile } from "@/lib/csv-export";
import { financeCopy } from "@/lib/finance-copy";
import {
  computeFinanceSummary,
  filterAndSortFinanceStudents,
  type FinanceFilter,
} from "@/lib/finance-view";
import { buildTelegramUrl, formatReminderTemplate } from "@/lib/reminders";
import { HTML_LANG_BY_LANGUAGE, ROUTE_SEO } from "@/lib/seo";
import { useSubscription } from "@/lib/subscription";
import {
  addDays,
  addMonthsToIso,
  buildFinancialReport,
  buildPayAmountPatch,
  buildPayDuePatch,
  currentDueDate,
  defaultMonthlyAmount,
  isPaymentOverdue,
  iso,
  money,
  paymentCycleSummary,
  startOfWeek,
  studentWeekdays,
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
  const fc = financeCopy(settings.language);
  const {
    students,
    activeStudents,
    now,
    updateStudent,
    addPaymentForStudent,
    updatePaymentForStudent,
    removePaymentForStudent,
    clearStudentHistoryForStudent,
    resetStudentPayment,
    clearAllFinances,
  } = useTutorData();
  const { studentLimit, isPro, capabilities } = useSubscription();
  const isPremium = capabilities.fullFinances;
  const search = Route.useSearch();
  const [activeTab, setActiveTab] = useState<"payments" | "report">(
    search.tab === "report" ? "report" : "payments",
  );
  useEffect(() => {
    if (search.tab === "report") setActiveTab("report");
  }, [search.tab]);

  const [query, setQuery] = useState("");
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [statusFilter, setStatusFilter] = useState<FinanceFilter>("all");
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [openDetailsIds, setOpenDetailsIds] = useState<Record<string, boolean>>({});
  const [extraPaymentIds, setExtraPaymentIds] = useState<Record<string, boolean>>({});
  const [extraFieldsIds, setExtraFieldsIds] = useState<Record<string, boolean>>({});
  const [draftAmounts, setDraftAmounts] = useState<Record<string, string>>({});
  const [draftDates, setDraftDates] = useState<Record<string, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [historyStudentId, setHistoryStudentId] = useState<string | null>(null);

  const [reportPreset, setReportPreset] = useState<"month" | "week" | "custom">("month");
  const [customFrom, setCustomFrom] = useState(() =>
    iso(new Date(now.getFullYear(), now.getMonth(), 1)),
  );
  const [customTo, setCustomTo] = useState(() => iso(now));

  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const todayIso = iso(now);

  useEffect(() => {
    if (!capabilities.fullFinances || !settings.autoPaid) return;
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
  }, [activeStudents, capabilities.fullFinances, settings.autoPaid, updateStudent]);

  const summary = useMemo(() => computeFinanceSummary(activeStudents, now), [activeStudents, now]);

  const visibleItems = useMemo(
    () =>
      filterAndSortFinanceStudents(activeStudents, {
        query,
        filter: statusFilter,
        now,
      }),
    [activeStudents, query, statusFilter, now],
  );

  const historyStudent = useMemo(
    () => activeStudents.find((student) => student.id === historyStudentId) ?? null,
    [activeStudents, historyStudentId],
  );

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

  const toggleDetails = (studentId: string) => {
    setOpenDetailsIds((prev) => ({ ...prev, [studentId]: !prev[studentId] }));
  };

  const handleSavePayment = (e: React.FormEvent, student: Student) => {
    e.preventDefault();
    const raw = draftAmounts[student.id] ?? "";
    const amt = money(Number(raw));
    if (amt <= 0) return;
    const payDate = draftDates[student.id] || todayIso;
    const payNote = draftNotes[student.id] || "";
    addPaymentForStudent(student.id, amt, payDate, payNote);
    toast.success(t("pay_added_toast"));
    setDraftAmounts((prev) => ({ ...prev, [student.id]: "" }));
    setDraftNotes((prev) => ({ ...prev, [student.id]: "" }));
    setExtraPaymentIds((prev) => ({ ...prev, [student.id]: false }));
    setExtraFieldsIds((prev) => ({ ...prev, [student.id]: false }));
  };

  const handleResetStudentPayment = (studentId: string) => {
    resetStudentPayment(studentId);
    setExtraPaymentIds((prev) => ({ ...prev, [studentId]: false }));
    setDraftAmounts((prev) => ({ ...prev, [studentId]: "" }));
    setDraftNotes((prev) => ({ ...prev, [studentId]: "" }));
    toast.success(fc.clearCyclePaymentToast);
  };

  const handleClearStudentHistory = (studentId: string) => {
    clearStudentHistoryForStudent(studentId);
  };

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
      lang: HTML_LANG_BY_LANGUAGE[settings.language] ?? settings.language,
      locale,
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

  const debtCardValue = summary.overdueDebt > 0 ? summary.overdueDebt : summary.totalRemaining;

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <SEO
        title={ROUTE_SEO.finances[settings.language].title}
        description={ROUTE_SEO.finances[settings.language].description}
        path="/finances"
        noIndex
      />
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
              data-testid="fin-tab-report"
              onClick={() => setActiveTab("report")}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === "report"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {!isPro ? (
                <Lock
                  className={`size-3 ${activeTab === "report" ? "text-accent-foreground" : "text-accent"}`}
                />
              ) : null}
              <span>{t("fin_tab_report")}</span>
              {!isPro ? (
                <span
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                    activeTab === "report"
                      ? "bg-accent-foreground/15 text-accent-foreground"
                      : "bg-accent/15 text-accent"
                  }`}
                >
                  Pro
                </span>
              ) : null}
            </button>
          </div>
        </div>

        {activeTab === "payments" ? (
          <>
            <section className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:grid-cols-3 sm:gap-4">
              <div
                className="animate-rise min-w-0 rounded-2xl bg-surface p-3.5 ring-1 ring-border sm:p-5"
                style={{ animationDelay: "0.04s" }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <WalletCards className="size-4 shrink-0 text-accent" />
                  <span className="truncate">{t("finance_expected")}</span>
                </div>
                <div className="mt-2 font-display text-xl font-bold tabular-nums sm:mt-3 sm:text-2xl">
                  {summary.expected.toLocaleString(locale)} {cur}
                </div>
              </div>

              <div
                className="animate-rise min-w-0 rounded-2xl bg-surface p-3.5 ring-1 ring-border sm:p-5"
                style={{ animationDelay: "0.08s" }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <Check className="size-4 shrink-0 text-emerald-400" />
                  <span className="truncate">{t("finance_paid")}</span>
                </div>
                <div className="mt-2 font-display text-xl font-bold tabular-nums text-emerald-400 sm:mt-3 sm:text-2xl">
                  {summary.paid.toLocaleString(locale)} {cur}
                </div>
              </div>

              <div
                className={`animate-rise col-span-2 min-w-0 rounded-2xl bg-surface p-3.5 ring-1 sm:col-span-1 sm:p-5 ${
                  summary.overdueDebt > 0
                    ? "ring-destructive/45"
                    : summary.totalRemaining > 0
                      ? "ring-amber-500/35"
                      : "ring-border"
                }`}
                style={{ animationDelay: "0.12s" }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                  <CircleDollarSign
                    className={`size-4 shrink-0 ${
                      summary.overdueDebt > 0
                        ? "text-destructive"
                        : summary.totalRemaining > 0
                          ? "text-amber-400"
                          : "text-emerald-400"
                    }`}
                  />
                  <span className="truncate">{fc.kpiDebtTitle}</span>
                </div>
                <div
                  className={`mt-2 font-display text-xl font-bold tabular-nums sm:mt-3 sm:text-2xl ${
                    summary.overdueDebt > 0
                      ? "text-destructive"
                      : summary.totalRemaining > 0
                        ? "text-amber-400"
                        : "text-emerald-400"
                  }`}
                >
                  {debtCardValue.toLocaleString(locale)} {cur}
                </div>
                <p className="mt-1 text-[11px] leading-snug text-muted-foreground tabular-nums">
                  {summary.overdueDebt > 0
                    ? fc.kpiRemainingSub.replace(
                        "{amount}",
                        `${summary.totalRemaining.toLocaleString(locale)} ${cur}`,
                      )
                    : summary.totalRemaining > 0
                      ? fc.kpiPendingSub
                      : fc.kpiNoOverdueSub}
                </p>
              </div>
            </section>

            <section className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold">{t("pay_title")}</h2>
                    <button
                      type="button"
                      onClick={() => setShowHowItWorks((v) => !v)}
                      aria-expanded={showHowItWorks}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-background/60 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                    >
                      <HelpCircle className="size-3.5 text-accent" />
                      <span>{t("pay_how_btn")}</span>
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{t("finance_payments_hint")}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {summary.expected > 0 || summary.paid > 0 || summary.totalRemaining > 0 ? (
                    confirmClearAll ? (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-2.5 py-1">
                        <button
                          type="button"
                          onClick={() => {
                            clearAllFinances();
                            setDraftAmounts({});
                            setDraftNotes({});
                            setConfirmClearAll(false);
                            toast.success(fc.clearAllDone);
                          }}
                          className="text-xs font-bold text-destructive hover:underline"
                        >
                          {fc.clearAllConfirm}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAll(false)}
                          aria-label={t("cancel")}
                          className="text-muted-foreground hover:text-foreground"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(true)}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/50 hover:text-destructive"
                      >
                        <RotateCcw className="size-3" />
                        <span>{fc.clearAllBtn}</span>
                      </button>
                    )
                  ) : null}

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

              {showHowItWorks ? (
                <div className="mt-4 space-y-1.5 rounded-xl border border-accent/30 bg-background/60 p-3.5 text-xs text-muted-foreground">
                  <p className="text-foreground">{t("pay_how_step1")}</p>
                  <p>{t("pay_how_step2")}</p>
                  <p>{t("pay_how_step3")}</p>
                </div>
              ) : null}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="tablist"
                  aria-label={fc.kpiDebtTitle}
                  className="inline-flex w-full flex-wrap gap-1 rounded-xl bg-background/60 p-1 ring-1 ring-border sm:w-auto"
                >
                  {(
                    [
                      { id: "all", label: fc.tabAll, count: activeStudents.length },
                      {
                        id: "unpaid",
                        label: fc.tabDebt,
                        count: summary.unpaidCount,
                        hasDebt: summary.overdueCount > 0,
                      },
                      { id: "paid", label: fc.tabPaid, count: summary.paidCount },
                    ] as const
                  ).map((item) => {
                    const active = statusFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setStatusFilter(item.id)}
                        className={`inline-flex flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors sm:flex-initial sm:gap-1.5 sm:px-3 sm:text-xs ${
                          active
                            ? "bg-accent text-accent-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <span>{item.label}</span>
                        <span
                          className={`tabular-nums ${
                            active
                              ? "opacity-90"
                              : "hasDebt" in item && item.hasDebt
                                ? "font-bold text-destructive"
                                : "text-muted-foreground"
                          }`}
                        >
                          ({item.count})
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:max-w-xs">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={t("finance_search")}
                    className="w-full rounded-xl border border-border bg-background/60 py-2 pl-10 pr-4 text-sm outline-none focus:border-accent"
                  />
                </div>
              </div>

              <ul className="mt-5 space-y-3.5">
                {visibleItems.map(({ student, cycle }) => {
                  const history = student.paymentHistory ?? [];
                  const defaultAmt = defaultMonthlyAmount(student);
                  const daysCount = studentWeekdays(student).length;
                  const lessonsPerWeek = daysCount > 0 ? daysCount : 1;
                  const effectiveNext = cycle.nextDate ?? "";

                  const paidDisplay = `${cycle.paidInCycle.toLocaleString(locale)} ${cur}`;
                  const expectedDisplay = `${cycle.expected.toLocaleString(locale)} ${cur}`;
                  const debtDisplay = `${cycle.debt.toLocaleString(locale)} ${cur}`;
                  const remainingDisplay = `${cycle.remaining.toLocaleString(locale)} ${cur}`;
                  const totalPaidDisplay = `${Math.max(cycle.totalPaidAllTime, cycle.paidInCycle).toLocaleString(locale)} ${cur}`;

                  const reminderAmt = cycle.remaining > 0 ? cycle.remaining : cycle.expected;
                  const reminderText = formatReminderTemplate(t("tg_pay_msg"), {
                    name: student.name,
                    amount: reminderAmt.toLocaleString(locale),
                    cur,
                  });
                  const telegramHref = buildTelegramUrl(reminderText, student.telegram);

                  const isDetailsOpen = Boolean(openDetailsIds[student.id]);
                  const showPaymentBox = !cycle.paid || Boolean(extraPaymentIds[student.id]);
                  const showExtraFields = Boolean(extraFieldsIds[student.id]);
                  const draftAmt = draftAmounts[student.id] ?? "";
                  const draftDateVal = draftDates[student.id] ?? todayIso;
                  const draftNoteVal = draftNotes[student.id] ?? "";
                  const parsedDraft = money(Number(draftAmt));

                  const statusChip = (() => {
                    if (cycle.paid) {
                      return {
                        label:
                          cycle.daysUntilNext != null
                            ? `${t("pay_status_paid")} · ${t("pay_days_left").replace(
                                "{n}",
                                String(Math.max(0, cycle.daysUntilNext)),
                              )}`
                            : t("pay_status_paid"),
                        tone: "border-emerald-500/30 bg-emerald-500/12 text-emerald-400",
                      };
                    }
                    if (cycle.overdue && cycle.daysOverdue > 0) {
                      return {
                        label: t("pay_days_overdue").replace("{n}", String(cycle.daysOverdue)),
                        tone: "border-destructive/35 bg-destructive/15 text-destructive",
                      };
                    }
                    if (cycle.partial) {
                      return {
                        label: t("pay_status_partial"),
                        tone: "border-amber-500/35 bg-amber-500/15 text-amber-300",
                      };
                    }
                    if (cycle.status === "due_today") {
                      return {
                        label: t("pay_due_today_label"),
                        tone: "border-amber-500/35 bg-amber-500/15 text-amber-300",
                      };
                    }
                    if (cycle.daysUntilDue != null && cycle.daysUntilDue > 0) {
                      return {
                        label: t("pay_next_in_days").replace("{n}", String(cycle.daysUntilDue)),
                        tone: "border-border bg-surface text-muted-foreground",
                      };
                    }
                    return {
                      label: t("pay_status_unpaid"),
                      tone: "border-border bg-surface text-muted-foreground",
                    };
                  })();

                  const quickFullAmount = cycle.remaining > 0 ? cycle.remaining : cycle.expected;
                  const quickHalfAmount = quickFullAmount > 0 ? money(quickFullAmount / 2) : 0;

                  return (
                    <li
                      key={student.id}
                      data-testid={`payment-card-${student.id}`}
                      className={`rounded-2xl border p-3.5 transition-colors sm:p-4 ${
                        cycle.debt > 0
                          ? "border-destructive/40 bg-destructive/[0.03]"
                          : cycle.paid
                            ? "border-emerald-500/25 bg-background/35"
                            : "border-border/80 bg-background/50"
                      }`}
                    >
                      {/* Header row: name, status badge, secondary actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="truncate font-display text-base font-bold">
                            {student.name}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${statusChip.tone}`}
                          >
                            <Clock className="size-3 shrink-0" />
                            {statusChip.label}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {!cycle.paid && reminderAmt > 0 ? (
                            capabilities.fullFinances ? (
                              <a
                                href={telegramHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  void navigator.clipboard?.writeText(reminderText);
                                  toast.success(t("tg_copied_toast"));
                                }}
                                aria-label={`${t("tg_remind_pay")}: ${student.name}`}
                                title={t("tg_remind_pay")}
                                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-surface/70 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                              >
                                <Send className="size-3.5" />
                                <span className="hidden sm:inline">Telegram</span>
                              </a>
                            ) : (
                              <Link
                                to="/premium"
                                title={t("prem_lock_finances")}
                                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-surface/70 px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                              >
                                <Lock className="size-3 text-accent" />
                                <span className="hidden sm:inline">Telegram</span>
                              </Link>
                            )
                          ) : null}

                          <button
                            type="button"
                            onClick={() => setHistoryStudentId(student.id)}
                            data-testid={`history-toggle-${student.id}`}
                            aria-label={`${t("pay_hist_btn")}: ${student.name}`}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-surface/70 px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                          >
                            {!isPro ? (
                              <Lock className="size-3 text-accent" />
                            ) : (
                              <History className="size-3.5 text-accent" />
                            )}
                            <span>{t("pay_hist_btn")}</span>
                            {history.length > 0 && isPro ? (
                              <span className="tabular-nums text-[10px] text-muted-foreground">
                                ({history.length})
                              </span>
                            ) : null}
                            {!isPro ? (
                              <span className="ml-0.5 rounded bg-accent/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-accent">
                                Pro
                              </span>
                            ) : null}
                          </button>

                          <button
                            type="button"
                            onClick={() => toggleDetails(student.id)}
                            aria-expanded={isDetailsOpen}
                            data-testid={`details-toggle-${student.id}`}
                            className={`inline-flex min-h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                              isDetailsOpen
                                ? "border-accent bg-accent/15 text-accent"
                                : "border-border bg-surface/70 text-muted-foreground hover:border-accent/50 hover:text-foreground"
                            }`}
                          >
                            <SlidersHorizontal className="size-3.5" />
                            <span>{isDetailsOpen ? fc.tariffBtnHide : fc.tariffBtnShow}</span>
                            <ChevronDown
                              className={`size-3.5 transition-transform ${
                                isDetailsOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {/* 3-Column Money Summary: Tariff | Paid | Debt / Remaining */}
                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-border/60 bg-surface/75 p-2.5 sm:gap-3 sm:p-3">
                        <div className="min-w-0">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                            {fc.colPlan}
                          </div>
                          <div className="mt-0.5 font-display text-sm font-bold tabular-nums sm:text-base">
                            {expectedDisplay}
                          </div>
                          {cycle.dueDate ? (
                            <div className="mt-0.5 truncate text-[10px] text-muted-foreground tabular-nums sm:text-[11px]">
                              {fc.dueDateShort.replace("{date}", formatIsoToDisplay(cycle.dueDate))}
                            </div>
                          ) : null}
                        </div>

                        <div className="min-w-0 border-l border-border/50 pl-2 sm:pl-3">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                            {fc.colPaid}
                          </div>
                          <div
                            className={`mt-0.5 font-display text-sm font-bold tabular-nums sm:text-base ${
                              cycle.paidInCycle > 0 ? "text-emerald-400" : "text-foreground"
                            }`}
                          >
                            {paidDisplay}
                          </div>
                          <div
                            role="progressbar"
                            aria-valuenow={cycle.progressPct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${student.name} ${fc.colPaid}`}
                            className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border/60"
                          >
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                cycle.paid ? "bg-emerald-400" : "bg-accent"
                              }`}
                              style={{ width: `${cycle.progressPct}%` }}
                            />
                          </div>
                        </div>

                        <div className="min-w-0 border-l border-border/50 pl-2 sm:pl-3">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                            {fc.colDebt}
                          </div>
                          {cycle.debt > 0 ? (
                            <>
                              <div className="mt-0.5 font-display text-sm font-bold tabular-nums text-destructive sm:text-base">
                                {debtDisplay}
                              </div>
                              <div className="mt-0.5 truncate text-[10px] font-semibold text-destructive/90 sm:text-[11px]">
                                {fc.debtOverdueLabel}
                              </div>
                            </>
                          ) : cycle.remaining > 0 ? (
                            <>
                              <div className="mt-0.5 font-display text-sm font-bold tabular-nums text-amber-300 sm:text-base">
                                {remainingDisplay}
                              </div>
                              <div className="mt-0.5 truncate text-[10px] font-medium text-amber-300/90 sm:text-[11px]">
                                {fc.debtPendingLabel}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="mt-0.5 font-display text-sm font-bold tabular-nums text-emerald-400 sm:text-base">
                                0 {cur}
                              </div>
                              <div className="mt-0.5 truncate text-[10px] text-emerald-400/90 sm:text-[11px]">
                                {cycle.nextDate
                                  ? fc.nextDateShort.replace(
                                      "{date}",
                                      formatIsoToDisplay(cycle.nextDate),
                                    )
                                  : fc.debtZeroLabel}
                              </div>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Direct Payment Input Area (Partial payments, 50%/100%, date & note on all tiers) */}
                      {showPaymentBox ? (
                        <form
                          onSubmit={(e) => handleSavePayment(e, student)}
                          className="mt-3 rounded-xl border border-accent/30 bg-surface/65 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor={`pay-input-${student.id}`}
                              className="text-xs font-bold text-foreground"
                            >
                              {fc.payPromptTitle}
                            </label>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {quickHalfAmount > 0 ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraftAmounts((prev) => ({
                                      ...prev,
                                      [student.id]: String(quickHalfAmount),
                                    }))
                                  }
                                  className="rounded-lg border border-border bg-background/70 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground tabular-nums transition-colors hover:border-accent/50 hover:text-foreground"
                                >
                                  {fc.payHalfQuick.replace(
                                    "{amount}",
                                    `${quickHalfAmount.toLocaleString(locale)} ${cur}`,
                                  )}
                                </button>
                              ) : null}

                              {quickFullAmount > 0 ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDraftAmounts((prev) => ({
                                      ...prev,
                                      [student.id]: String(quickFullAmount),
                                    }))
                                  }
                                  className="rounded-lg border border-accent/40 bg-accent/10 px-2.5 py-1 text-[11px] font-semibold text-accent tabular-nums transition-colors hover:bg-accent/20"
                                >
                                  {fc.payFullQuick.replace(
                                    "{amount}",
                                    `${quickFullAmount.toLocaleString(locale)} ${cur}`,
                                  )}
                                </button>
                              ) : null}

                              <button
                                type="button"
                                onClick={() =>
                                  setExtraFieldsIds((prev) => ({
                                    ...prev,
                                    [student.id]: !prev[student.id],
                                  }))
                                }
                                aria-expanded={showExtraFields}
                                className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                              >
                                {fc.payMoreDetails}
                              </button>

                              {cycle.paid || cycle.paidInCycle > 0 ? (
                                <button
                                  type="button"
                                  data-testid={`clear-payment-${student.id}`}
                                  onClick={() => handleResetStudentPayment(student.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <Trash2 className="size-3" />
                                  <span>{fc.clearCyclePaymentBtn}</span>
                                </button>
                              ) : null}
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center gap-2">
                            <input
                              id={`pay-input-${student.id}`}
                              type="number"
                              min={0.5}
                              step="0.5"
                              inputMode="decimal"
                              placeholder={fc.payInputPlaceholder.replace("{cur}", cur)}
                              className={`${inputClass} min-w-0 flex-1 sm:max-w-[220px] font-semibold tabular-nums`}
                              value={draftAmt}
                              onChange={(e) =>
                                setDraftAmounts((prev) => ({
                                  ...prev,
                                  [student.id]: e.target.value,
                                }))
                              }
                            />

                            <Button
                              type="submit"
                              size="sm"
                              disabled={!draftAmt || parsedDraft <= 0}
                              className="min-h-9 shrink-0 rounded-lg bg-accent px-4 text-xs font-bold text-accent-foreground hover:opacity-90"
                            >
                              <Check className="size-3.5" />
                              <span>{fc.payRecordBtn}</span>
                            </Button>

                            {!cycle.paid && cycle.expected === 0 ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  const dueTarget = cycle.dueDate ?? todayIso;
                                  updateStudent(student.id, {
                                    payDue: student.payDue || todayIso,
                                    paidUntil: dueTarget,
                                    nextPayDue:
                                      student.nextPayDue && student.nextPayDue > dueTarget
                                        ? student.nextPayDue
                                        : addMonthsToIso(dueTarget, 1),
                                  });
                                  toast.success(t("pay_added_toast"));
                                }}
                                className="min-h-9 shrink-0 rounded-lg px-3 text-xs font-semibold"
                              >
                                <Check className="size-3.5" />
                                <span>{t("pay_mark")}</span>
                              </Button>
                            ) : null}

                            {cycle.paid ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  setExtraPaymentIds((prev) => ({
                                    ...prev,
                                    [student.id]: false,
                                  }))
                                }
                                className="min-h-9 shrink-0 rounded-lg px-2.5 text-xs text-muted-foreground"
                              >
                                <X className="size-3.5" />
                              </Button>
                            ) : null}
                          </div>

                          {showExtraFields ? (
                            <div className="mt-2.5 grid gap-2 border-t border-border/50 pt-2.5 sm:grid-cols-2">
                              <DatePickerField
                                ariaLabel={t("pay_date_label")}
                                placeholder={t("dp_placeholder")}
                                value={draftDateVal}
                                onChange={(v) =>
                                  setDraftDates((prev) => ({ ...prev, [student.id]: v }))
                                }
                              />
                              <input
                                type="text"
                                aria-label={t("pay_note_label")}
                                placeholder={t("pay_note_ph")}
                                className={inputClass}
                                value={draftNoteVal}
                                onChange={(e) =>
                                  setDraftNotes((prev) => ({
                                    ...prev,
                                    [student.id]: e.target.value,
                                  }))
                                }
                              />
                            </div>
                          ) : null}
                        </form>
                      ) : (
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3 py-2">
                          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                            <Check className="size-4 shrink-0" />
                            <span>{fc.paySettledNote}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setExtraPaymentIds((prev) => ({ ...prev, [student.id]: true }))
                              }
                              className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-border bg-surface/80 px-2.5 text-[11px] font-semibold text-foreground transition-colors hover:border-accent/50"
                            >
                              <Plus className="size-3" />
                              <span>{fc.payExtraToggle.replace(/^\+\s*/, "")}</span>
                            </button>

                            <button
                              type="button"
                              data-testid={`clear-payment-${student.id}`}
                              onClick={() => handleResetStudentPayment(student.id)}
                              className="inline-flex min-h-7 items-center gap-1 rounded-lg border border-border/80 bg-surface/60 px-2.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-3" />
                              <span>{fc.clearCyclePaymentBtn}</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Collapsible Rate & Schedule panel (clearly separated from payment recording) */}
                      {isDetailsOpen ? (
                        <div className="mt-3.5 rounded-xl border border-border/60 bg-surface/60 p-3.5">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-muted-foreground">
                              {fc.tariffSectionTitle}
                            </span>
                            <span className="text-xs font-medium tabular-nums text-muted-foreground">
                              {t("pay_total_ever").replace("{amount}", totalPaidDisplay)}
                            </span>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-3">
                            <div className="min-w-0">
                              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                {t("pay_due_day_label")}
                              </label>
                              <DatePickerField
                                ariaLabel={t("pay_due_day_label")}
                                placeholder={t("dp_placeholder")}
                                value={student.payDue ?? ""}
                                onChange={(newDue) => {
                                  updateStudent(student.id, buildPayDuePatch(student, newDue, now));
                                }}
                              />
                              <p className="mt-1 text-[10px] text-muted-foreground">
                                {t("pay_due_hint")}
                              </p>
                            </div>

                            <div className="min-w-0">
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
                                  updateStudent(student.id, buildPayAmountPatch(student, num, now));
                                }}
                              />
                            </div>

                            <div className="min-w-0">
                              <div className="mb-1 flex items-center justify-between gap-2">
                                <label className="block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                  {t("pay_next_until_label")}
                                </label>
                                {(cycle.paid || !cycle.overdue) &&
                                cycle.daysUntilNext != null &&
                                cycle.daysUntilNext >= 0 ? (
                                  <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                                    {t("pay_days_left").replace("{n}", String(cycle.daysUntilNext))}
                                  </span>
                                ) : null}
                              </div>
                              <DatePickerField
                                ariaLabel={t("pay_next_until_label")}
                                placeholder={t("dp_placeholder")}
                                value={effectiveNext}
                                onChange={(newNext) => {
                                  updateStudent(student.id, { nextPayDue: newNext });
                                }}
                              />
                              <p className="mt-1 text-[10px] text-muted-foreground">
                                {t("pay_next_hint")}
                              </p>
                            </div>
                          </div>

                          {!student.payDue && student.payAmount == null ? (
                            <p className="mt-2.5 text-[11px] text-muted-foreground">
                              {t("fin_auto_calc")
                                .replace("{n}", String(lessonsPerWeek))
                                .replace("{price}", String(student.price || 0))
                                .replaceAll("{cur}", cur)
                                .replace("{total}", String(defaultAmt))}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>

              {activeStudents.length === 0 ? (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border/80 bg-background/40 px-4 py-5">
                  <p className="text-sm text-muted-foreground">{t("finance_empty")}</p>
                  <Button
                    asChild
                    size="sm"
                    className="rounded-lg bg-accent text-xs font-bold text-accent-foreground"
                  >
                    <Link to="/students">
                      <Plus className="size-3.5" />
                      <span>{fc.addStudentCta}</span>
                    </Link>
                  </Button>
                </div>
              ) : visibleItems.length === 0 ? (
                <p className="mt-6 rounded-xl border border-dashed border-border/70 px-4 py-5 text-sm text-muted-foreground">
                  {query.trim()
                    ? fc.filterEmptySearch
                    : statusFilter === "unpaid"
                      ? fc.filterEmptyDebt
                      : fc.filterEmptyPaid}
                </p>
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
        ) : !isPro ? (
          <section
            data-testid="report-pro-locked"
            className="animate-rise mt-6 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-8 sm:p-8"
          >
            <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-border p-6">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-accent/15 p-2 text-accent">
                  <Lock className="size-4" />
                </div>
                <div className="space-y-1">
                  <p className="font-display text-base font-bold text-foreground">
                    {t("rep_title")} · Premium Pro
                  </p>
                  <p className="text-sm text-muted-foreground">{t("rep_pro_locked")}</p>
                </div>
              </div>
              <Link
                to="/premium"
                className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                {t("pay_pro_cta")}
              </Link>
            </div>
          </section>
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

      <StudentPaymentHistoryDialog
        student={historyStudent}
        isPro={isPro}
        now={now}
        onOpenChange={(open) => {
          if (!open) setHistoryStudentId(null);
        }}
        onUpdatePayment={updatePaymentForStudent}
        onRemovePayment={removePaymentForStudent}
        onClearStudentHistory={handleClearStudentHistory}
      />
    </div>
  );
}
