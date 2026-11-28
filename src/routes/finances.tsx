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
  Search,
  Send,
  WalletCards,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { StudentPaymentHistoryDialog } from "@/components/StudentPaymentHistoryDialog";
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
  buildPayAmountPatch,
  buildPayDuePatch,
  currentDueDate,
  defaultMonthlyAmount,
  isPaymentOverdue,
  iso,
  money,
  paidForCycle,
  paymentAmount,
  paymentCycleSummary,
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
  const { studentLimit, isPremium, isPro } = useSubscription();
  const search = Route.useSearch();
  const [activeTab, setActiveTab] = useState<"payments" | "report">(
    search.tab === "report" ? "report" : "payments",
  );
  useEffect(() => {
    if (search.tab === "report") setActiveTab("report");
  }, [search.tab]);

  const [query, setQuery] = useState("");
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const [openDetailsIds, setOpenDetailsIds] = useState<Record<string, boolean>>({});
  const [composerId, setComposerId] = useState<string | null>(null);
  const [draftAmount, setDraftAmount] = useState("");
  const [draftDate, setDraftDate] = useState(() => iso(now));
  const [draftNote, setDraftNote] = useState("");
  const [historyStudentId, setHistoryStudentId] = useState<string | null>(null);

  const [reportPreset, setReportPreset] = useState<"month" | "week" | "custom">("month");
  const [customFrom, setCustomFrom] = useState(() =>
    iso(new Date(now.getFullYear(), now.getMonth(), 1)),
  );
  const [customTo, setCustomTo] = useState(() => iso(now));

  const q = query.trim().toLowerCase();
  const visibleStudents = q
    ? activeStudents.filter((student) => student.name.toLowerCase().includes(q))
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
      paid: sumMoney(activeStudents.map((student) => paidForCycle(student, now))),
      debt: sumMoney(activeStudents.map((student) => studentDebt(student, now))),
    };
  }, [activeStudents, now]);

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

  const toggleDetails = (studentId: string) => {
    setOpenDetailsIds((prev) => ({ ...prev, [studentId]: !prev[studentId] }));
  };

  const openComposer = (student: Student) => {
    if (composerId === student.id) {
      setComposerId(null);
      return;
    }
    const cycle = paymentCycleSummary(student, now);
    const suggested = cycle.remaining > 0 ? cycle.remaining : cycle.expected;
    setComposerId(student.id);
    setDraftAmount(suggested > 0 ? String(suggested) : "");
    setDraftDate(iso(now));
    setDraftNote("");
  };

  const handleSavePayment = (e: React.FormEvent, student: Student) => {
    e.preventDefault();
    const amt = money(Number(draftAmount));
    if (amt <= 0) return;
    addPaymentForStudent(student.id, amt, draftDate || iso(now), draftNote);
    toast.success(t("pay_added_toast"));
    setComposerId(null);
    setDraftAmount("");
    setDraftNote("");
  };

  const handleClearStudentHistory = (studentId: string) => {
    updateStudent(studentId, { paymentHistory: [], paidUntil: undefined });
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

              {showHowItWorks ? (
                <div className="mt-4 space-y-1.5 rounded-xl border border-accent/30 bg-background/60 p-3.5 text-xs text-muted-foreground">
                  <p className="text-foreground">{t("pay_how_step1")}</p>
                  <p>{t("pay_how_step2")}</p>
                  <p>{t("pay_how_step3")}</p>
                </div>
              ) : null}

              <div className="relative mt-5 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t("finance_search")}
                  className="w-full rounded-full border border-border bg-background/60 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-accent"
                />
              </div>

              <ul className="mt-5 space-y-3">
                {visibleStudents.map((student) => {
                  const cycle = paymentCycleSummary(student, now);
                  const history = student.paymentHistory ?? [];
                  const hasCycleRecords = Boolean(
                    cycle.dueDate && history.some((p) => p.cycleDue === cycle.dueDate),
                  );
                  const defaultAmt = defaultMonthlyAmount(student);
                  const daysCount = studentWeekdays(student).length;
                  const lessonsPerWeek = daysCount > 0 ? daysCount : 1;
                  const effectiveNext = cycle.nextDate ?? "";

                  const paidDisplay = `${cycle.paidInCycle.toLocaleString(locale)} ${cur}`;
                  const expectedDisplay = `${cycle.expected.toLocaleString(locale)} ${cur}`;
                  const totalPaidDisplay = `${Math.max(cycle.totalPaidAllTime, cycle.paidInCycle).toLocaleString(locale)} ${cur}`;

                  const reminderAmt = cycle.remaining > 0 ? cycle.remaining : cycle.expected;
                  const reminderText = formatReminderTemplate(t("tg_pay_msg"), {
                    name: student.name,
                    amount: reminderAmt.toLocaleString(locale),
                    cur,
                  });
                  const telegramHref = buildTelegramUrl(reminderText, student.telegram);
                  const isDetailsOpen = Boolean(openDetailsIds[student.id]);
                  const isComposerOpen = composerId === student.id;

                  const statusExplanation = (() => {
                    if (cycle.paid && cycle.nextDate) {
                      return t("pay_explain_paid").replace(
                        "{date}",
                        formatIsoToDisplay(cycle.nextDate),
                      );
                    }
                    if (cycle.debt > 0 && cycle.dueDate) {
                      return t("pay_explain_overdue")
                        .replace("{date}", formatIsoToDisplay(cycle.dueDate))
                        .replace("{amount}", `${cycle.debt.toLocaleString(locale)} ${cur}`);
                    }
                    if (cycle.status === "due_today" && cycle.dueDate) {
                      return t("pay_explain_today")
                        .replace("{date}", formatIsoToDisplay(cycle.dueDate))
                        .replace("{amount}", `${cycle.remaining.toLocaleString(locale)} ${cur}`);
                    }
                    if (cycle.dueDate && cycle.remaining > 0) {
                      return t("pay_explain_upcoming")
                        .replace("{date}", formatIsoToDisplay(cycle.dueDate))
                        .replace("{amount}", `${cycle.remaining.toLocaleString(locale)} ${cur}`);
                    }
                    if (!cycle.dueDate) {
                      return t("pay_explain_unset");
                    }
                    return null;
                  })();

                  const countdownChip = (() => {
                    if (cycle.paid && cycle.daysUntilNext != null) {
                      return {
                        label: t("pay_days_left").replace(
                          "{n}",
                          String(Math.max(0, cycle.daysUntilNext)),
                        ),
                        tone:
                          cycle.daysUntilNext <= 3
                            ? "border-amber-500/35 bg-amber-500/15 text-amber-300"
                            : "border-emerald-500/30 bg-emerald-500/15 text-emerald-400",
                      };
                    }
                    if (cycle.overdue && cycle.daysOverdue > 0) {
                      return {
                        label: t("pay_days_overdue").replace("{n}", String(cycle.daysOverdue)),
                        tone: "border-destructive/30 bg-destructive/15 text-destructive",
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
                        tone: "border-border bg-background/60 text-muted-foreground",
                      };
                    }
                    return null;
                  })();

                  return (
                    <li
                      key={student.id}
                      data-testid={`payment-card-${student.id}`}
                      className="rounded-xl border border-border/60 bg-background/40 p-3.5 sm:p-4"
                    >
                      {/* Compact main row */}
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="min-w-0 space-y-1">
                          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="truncate font-display text-sm font-bold sm:text-base">
                              {student.name}
                            </span>
                            <span className="text-xs font-medium tabular-nums text-muted-foreground">
                              {expectedDisplay}
                              {t("st_per_mo_short")}
                            </span>
                          </div>

                          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
                            {cycle.paid ? (
                              <span className="inline-flex items-center rounded-full border border-accent/35 bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                                {t("pay_status_paid")}
                              </span>
                            ) : cycle.partial ? (
                              <span className="inline-flex items-center rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                                {t("pay_status_partial")} · {paidDisplay} / {expectedDisplay}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-border bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                                {t("pay_status_unpaid")}
                              </span>
                            )}

                            {cycle.debt > 0 ? (
                              <span className="inline-flex items-center rounded-full border border-destructive/30 bg-destructive/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-destructive">
                                {t("pay_debt_badge").replace(
                                  "{amount}",
                                  `${cycle.debt.toLocaleString(locale)} ${cur}`,
                                )}
                              </span>
                            ) : cycle.remaining > 0 ? (
                              <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-amber-300">
                                {t("pay_to_pay_badge").replace(
                                  "{amount}",
                                  `${cycle.remaining.toLocaleString(locale)} ${cur}`,
                                )}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400">
                                {t("pay_no_debt")}
                              </span>
                            )}

                            {countdownChip ? (
                              <span
                                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${countdownChip.tone}`}
                              >
                                <Clock className="size-3 shrink-0" />
                                {countdownChip.label}
                              </span>
                            ) : null}
                          </div>

                          {statusExplanation ? (
                            <p className="text-[11px] leading-snug text-muted-foreground">
                              {statusExplanation}
                            </p>
                          ) : null}
                        </div>

                        {/* Actions: Mark paid + Small Details button (Premium Pro) */}
                        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5 sm:shrink-0 sm:gap-2">
                          {cycle.paid && !hasCycleRecords ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => {
                                updateStudent(student.id, { paidUntil: undefined });
                                toast.success(t("pay_unmarked_toast"));
                              }}
                              className="min-h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
                            >
                              {t("pay_unmark_btn")}
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant={cycle.paid ? "secondary" : "outline"}
                              disabled={cycle.paid}
                              onClick={() => {
                                const today = iso(now);
                                if (cycle.expected > 0) {
                                  addPaymentForStudent(
                                    student.id,
                                    cycle.remaining > 0 ? cycle.remaining : cycle.expected,
                                    today,
                                    t("pay_full_note"),
                                  );
                                  toast.success(t("pay_added_toast"));
                                } else {
                                  const dueTarget = cycle.dueDate ?? today;
                                  updateStudent(student.id, {
                                    payDue: student.payDue || today,
                                    paidUntil: dueTarget,
                                    nextPayDue:
                                      student.nextPayDue && student.nextPayDue > dueTarget
                                        ? student.nextPayDue
                                        : addMonthsToIso(dueTarget, 1),
                                  });
                                }
                              }}
                              className={`min-h-8 rounded-full px-3 text-xs ${cycle.paid ? "text-accent" : ""}`}
                            >
                              <Check className="size-3.5" />
                              <span>{cycle.paid ? t("pay_paid") : t("pay_mark")}</span>
                            </Button>
                          )}

                          {/* Details button (available on all plans) */}
                          <button
                            type="button"
                            onClick={() => toggleDetails(student.id)}
                            aria-expanded={isDetailsOpen}
                            data-testid={`details-toggle-${student.id}`}
                            className={`inline-flex min-h-8 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold transition-colors ${
                              isDetailsOpen
                                ? "border-accent bg-accent/15 text-accent"
                                : "border-border bg-surface/70 text-muted-foreground hover:border-accent/50 hover:text-foreground"
                            }`}
                          >
                            <span>
                              {isDetailsOpen ? t("pay_details_hide") : t("pay_details_btn")}
                            </span>
                            <ChevronDown
                              className={`size-3.5 transition-transform ${
                                isDetailsOpen ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          {/* Small per-student History modal button (Premium Pro) */}
                          <button
                            type="button"
                            onClick={() => setHistoryStudentId(student.id)}
                            data-testid={`history-toggle-${student.id}`}
                            aria-label={`${t("pay_hist_btn")}: ${student.name}`}
                            className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border bg-surface/70 px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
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
                              <span className="ml-0.5 rounded-full bg-accent/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-accent">
                                Pro
                              </span>
                            ) : null}
                          </button>
                        </div>
                      </div>

                      {/* Expanded Details panel (available on Free, Premium & Premium Pro) */}
                      {isDetailsOpen ? (
                        <div className="mt-3.5 border-t border-border/50 pt-3.5">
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
                            <p className="mt-2 text-[11px] text-muted-foreground">
                              {t("fin_auto_calc")
                                .replace("{n}", String(lessonsPerWeek))
                                .replace("{price}", String(student.price || 0))
                                .replaceAll("{cur}", cur)
                                .replace("{total}", String(defaultAmt))}
                            </p>
                          ) : null}

                          <div className="mt-3 rounded-xl border border-border/60 bg-surface/60 p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 text-xs">
                                <span className="font-bold text-foreground">
                                  {t("pay_period_label")}:
                                </span>
                                <span className="font-medium tabular-nums text-muted-foreground">
                                  {t("pay_paid_progress")
                                    .replace("{paid}", paidDisplay)
                                    .replace("{total}", expectedDisplay)}
                                </span>
                              </div>
                              <span className="text-xs font-medium tabular-nums text-muted-foreground">
                                {t("pay_total_ever").replace("{amount}", totalPaidDisplay)}
                              </span>
                            </div>

                            <div
                              role="progressbar"
                              aria-valuenow={cycle.progressPct}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={`${student.name} ${t("pay_period_label")}`}
                              className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-border/60"
                            >
                              <div
                                className="h-full rounded-full bg-accent transition-all duration-300"
                                style={{ width: `${cycle.progressPct}%` }}
                              />
                            </div>

                            <div className="mt-3 flex min-w-0 max-w-full flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openComposer(student)}
                                aria-expanded={isComposerOpen}
                                className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors ${
                                  isComposerOpen
                                    ? "border-accent bg-accent text-accent-foreground"
                                    : "border-border bg-background/60 text-foreground hover:border-accent/50"
                                }`}
                              >
                                {isComposerOpen ? (
                                  <X className="size-3.5" />
                                ) : (
                                  <Plus className="size-3.5" />
                                )}
                                <span>{t("pay_add_btn")}</span>
                              </button>

                              {!cycle.paid && reminderAmt > 0 ? (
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
                                  className="inline-flex min-h-8 items-center justify-center gap-1 rounded-full border border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                                >
                                  <Send className="size-3.5" />
                                  <span>Telegram</span>
                                </a>
                              ) : null}

                              <span className="text-[11px] text-muted-foreground">
                                {t("pay_partial_hint")}
                              </span>
                            </div>

                            {isComposerOpen ? (
                              <form
                                onSubmit={(e) => handleSavePayment(e, student)}
                                className="mt-3 space-y-3 rounded-xl border border-accent/35 bg-background/70 p-3.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    {t("pay_amount_partial")} ({cur})
                                  </span>
                                  {cycle.expected > 0 ? (
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDraftAmount(String(money(cycle.expected / 2)))
                                        }
                                        className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                                      >
                                        {t("pay_fill_half")}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDraftAmount(
                                            String(
                                              cycle.remaining > 0
                                                ? cycle.remaining
                                                : cycle.expected,
                                            ),
                                          )
                                        }
                                        className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                                      >
                                        {t("pay_fill_rest")}
                                      </button>
                                    </div>
                                  ) : null}
                                </div>

                                <div className="grid gap-2.5 sm:grid-cols-3">
                                  <input
                                    type="number"
                                    min={0.5}
                                    step="0.5"
                                    required
                                    aria-label={t("pay_amount_partial")}
                                    placeholder="0"
                                    className={inputClass}
                                    value={draftAmount}
                                    onChange={(e) => setDraftAmount(e.target.value)}
                                  />
                                  <DatePickerField
                                    ariaLabel={t("pay_date_label")}
                                    placeholder={t("dp_placeholder")}
                                    value={draftDate}
                                    onChange={(v) => setDraftDate(v)}
                                  />
                                  <input
                                    type="text"
                                    aria-label={t("pay_note_label")}
                                    placeholder={t("pay_note_ph")}
                                    className={inputClass}
                                    value={draftNote}
                                    onChange={(e) => setDraftNote(e.target.value)}
                                  />
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <Button
                                    type="submit"
                                    size="sm"
                                    disabled={!draftAmount || money(Number(draftAmount)) <= 0}
                                    className="rounded-full bg-accent px-4 text-xs font-bold text-accent-foreground hover:opacity-90"
                                  >
                                    <Check className="size-3.5" />
                                    {t("pay_save_btn")}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setComposerId(null)}
                                    className="rounded-full px-3 text-xs text-muted-foreground"
                                  >
                                    {t("cancel")}
                                  </Button>
                                </div>
                              </form>
                            ) : null}
                          </div>
                        </div>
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

      <StudentPaymentHistoryDialog
        student={historyStudent}
        isPro={isPro}
        now={now}
        onOpenChange={(open) => {
          if (!open) setHistoryStudentId(null);
        }}
        onRemovePayment={removePaymentForStudent}
        onClearStudentHistory={handleClearStudentHistory}
      />
    </div>
  );
}
