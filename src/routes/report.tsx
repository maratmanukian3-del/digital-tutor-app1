import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  FileSpreadsheet,
  Printer,
  Save,
  Upload,
  Wallet,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { HourlyLoad } from "@/components/HourlyLoad";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { usePlural } from "@/lib/plural";
import {
  buildBackup,
  buildIncomeCsv,
  buildPaymentsCsv,
  datedName,
  downloadFile,
  parseBackup,
  periodSlots,
} from "@/lib/export";
import { buildICS } from "@/lib/ics";
import {
  buildPoints,
  earnedIncome,
  money,
  iso,
  studentDebt,
  sumMoney,
  useTutorData,
  type Student,
} from "@/lib/tutor-data";

export const Route = createFileRoute("/report")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Отчёт по урокам и доходу — Digital Tutor" },
      {
        name: "description",
        content:
          "Отчёт репетитора за месяц: подтверждённый доход, проведённые и отменённые уроки, нагрузка по часам, экспорт CSV и бэкап.",
      },
      { property: "og:title", content: "Отчёт по урокам и доходу — Digital Tutor" },
      { property: "og:description", content: "Доход, посещаемость и нагрузка по часам за период." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ReportPage,
});

function Stat({
  label,
  value,
  hint,
  danger,
}: {
  label: string;
  value: string;
  hint?: string;
  danger?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-surface p-5 ring-1 ring-border">
      <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className={`mt-2 font-display text-2xl font-bold ${danger ? "text-destructive" : ""}`}>
        {value}
      </div>
      {hint ? <div className="mt-1 text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}

function ToolButton({
  onClick,
  icon: Icon,
  children,
}: {
  onClick: () => void;
  icon: typeof Download;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
    >
      <Icon className="size-3.5" />
      {children}
    </button>
  );
}

function ReportPage() {
  const { t, settings } = useSettings();
  const plural = usePlural();
  const { students, activeStudents, now } = useTutorData();
  const [offset, setOffset] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { replaceStudents } = useTutorData();

  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const fmt = (n: number) => `${n.toLocaleString(locale)} ${cur}`;

  const from = useMemo(
    () => new Date(now.getFullYear(), now.getMonth() + offset, 1),
    [now, offset],
  );
  const to = useMemo(() => new Date(from.getFullYear(), from.getMonth() + 1, 0), [from]);

  const slots = useMemo(() => periodSlots(students, from, to), [students, from, to]);
  const points = useMemo(
    () => buildPoints(students, from, to, new Set(), now),
    [students, from, to, now],
  );
  const confirmed = useMemo(() => earnedIncome(students, from, to, now), [students, from, to, now]);

  const stats = useMemo(() => {
    const today = iso(now);
    const past = slots.filter((s) => s.date <= today);
    const held = past.filter((s) => s.status === "done").length;
    const canceled = slots.filter((s) => s.status === "canceled").length;
    const absent = past.filter((s) => s.status === "absent").length;
    // посещаемость считаем только по прошедшим урокам, иначе будущее занижает процент
    const planned = past.filter((s) => s.status !== "canceled").length;
    const attendance = planned ? Math.round((held / planned) * 100) : 0;
    const plan = sumMoney(
      slots
        .filter((s) => s.status !== "canceled" && s.status !== "absent")
        .map((s) => money(s.student.price)),
    );
    const debt = sumMoney(activeStudents.map((s) => studentDebt(s, now)));
    return { held, canceled, absent, attendance, plan, debt, total: slots.length };
  }, [slots, activeStudents, now]);

  const perStudent = useMemo(() => {
    const map = new Map<
      string,
      { student: Student; lessons: number; held: number; income: number }
    >();
    for (const slot of slots) {
      const entry = map.get(slot.student.id) ?? {
        student: slot.student,
        lessons: 0,
        held: 0,
        income: 0,
      };
      entry.lessons += slot.status === "canceled" ? 0 : 1;
      if (slot.status === "done") {
        entry.held += 1;
        entry.income = sumMoney([
          entry.income,
          slot.student.completedLessons?.[slot.date] ?? slot.student.price,
        ]);
      }
      map.set(slot.student.id, entry);
    }
    return [...map.values()].sort((a, b) => b.income - a.income);
  }, [slots]);

  const flash = (message: string) => {
    setNotice(message);
    setTimeout(() => setNotice(null), 2500);
  };

  const exportCsv = () => {
    downloadFile(
      datedName(
        `digital-tutor-${from.getFullYear()}-${String(from.getMonth() + 1).padStart(2, "0")}`,
        "csv",
      ),
      buildIncomeCsv(students, from, to, settings),
      "text/csv;charset=utf-8",
    );
    flash(t("feat_export_csv"));
  };

  const exportPayments = () => {
    downloadFile(
      datedName("digital-tutor-payments", "csv"),
      buildPaymentsCsv(students, settings, now),
      "text/csv;charset=utf-8",
    );
    flash(t("feat_export_csv"));
  };

  const exportBackup = () => {
    downloadFile(
      datedName("digital-tutor-backup", "json"),
      buildBackup(students, settings),
      "application/json",
    );
    flash(t("feat_export_json"));
  };

  const exportIcs = () => {
    downloadFile(datedName("digital-tutor", "ics"), buildICS(slots), "text/calendar;charset=utf-8");
    flash(t("feat_export_ics"));
  };

  const importBackup = async (file?: File) => {
    if (!file) return;
    const text = await file.text();
    const parsed = parseBackup(text);
    if (!parsed) {
      flash(t("feat_nothing"));
      return;
    }
    if (!window.confirm(t("feat_restore_confirm"))) return;
    replaceStudents(parsed.students);
    flash(t("feat_saved"));
  };

  const periodLabel = from.toLocaleDateString(locale, { month: "long", year: "numeric" });

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              {t("feat_report_title")}
            </h1>
            <p className="animate-rise mt-2 text-sm text-muted-foreground">
              {t("feat_report_sub")}
            </p>
            <p className="mt-1 hidden text-sm font-semibold print:block">{periodLabel}</p>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-border bg-surface p-1 print:hidden">
            <button
              onClick={() => setOffset((o) => o - 1)}
              aria-label={t("period_prev")}
              className="rounded-full p-2 text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={() => setOffset(0)}
              className="px-2 text-xs font-semibold capitalize"
              title={t("period_today")}
            >
              {periodLabel}
            </button>
            <button
              onClick={() => setOffset((o) => o + 1)}
              aria-label={t("period_next")}
              className="rounded-full p-2 text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 print:hidden">
          <ToolButton onClick={exportCsv} icon={FileSpreadsheet}>
            {t("feat_export_csv")}
          </ToolButton>
          <ToolButton onClick={exportPayments} icon={Wallet}>
            {t("feat_export_csv")} · {t("feat_payments")}
          </ToolButton>
          <ToolButton onClick={exportBackup} icon={Save}>
            {t("feat_export_json")}
          </ToolButton>
          <ToolButton onClick={exportIcs} icon={CalendarDays}>
            {t("feat_export_ics")}
          </ToolButton>
          <ToolButton onClick={() => window.print()} icon={Printer}>
            {t("feat_print")}
          </ToolButton>
          <ToolButton onClick={() => fileRef.current?.click()} icon={Upload}>
            {t("feat_import_json")}
          </ToolButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void importBackup(e.target.files?.[0])}
          />
        </div>

        {notice ? (
          <p className="mt-3 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2 text-xs font-semibold text-accent">
            {notice}
          </p>
        ) : null}

        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label={t("feat_income_confirmed")}
            value={fmt(confirmed)}
            hint={`${stats.held} ${plural.lessons(stats.held)}`}
          />
          <Stat
            label={t("feat_income_plan")}
            value={fmt(stats.plan)}
            hint={`${stats.total} ${plural.lessons(stats.total)}`}
          />
          <Stat
            label={t("feat_attendance")}
            value={`${stats.attendance}%`}
            hint={`${stats.absent} ${t("feat_absent_count")} · ${stats.canceled} ${t("feat_canceled_count")}`}
          />
          <Stat
            label={t("finance_debt")}
            value={fmt(stats.debt)}
            danger={stats.debt > 0}
            hint={`${activeStudents.length} ${t("feat_students_table").toLowerCase()}`}
          />
        </section>

        <section className="mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-accent/10">
              <Clock3 className="size-4 text-accent" />
            </div>
            <h2 className="font-display text-lg font-bold">{t("feat_hourly")}</h2>
          </div>
          <HourlyLoad slots={slots} />
        </section>

        <section className="mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8">
          <h2 className="mb-4 font-display text-lg font-bold">{t("feat_report_students")}</h2>
          {perStudent.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("feat_nothing")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[28rem] text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
                    <th className="pb-2 font-semibold">{t("feat_students_table")}</th>
                    <th className="pb-2 text-right font-semibold">{t("feat_table_lessons")}</th>
                    <th className="pb-2 text-right font-semibold">{t("feat_table_income")}</th>
                    <th className="pb-2 text-right font-semibold">{t("feat_table_debt")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {perStudent.map((row) => {
                    const debt = studentDebt(row.student, now);
                    return (
                      <tr key={row.student.id}>
                        <td className="py-2 pr-3">
                          <span className="font-semibold">{row.student.name}</span>
                          {row.student.level ? (
                            <span className="ml-2 text-xs text-muted-foreground">
                              {row.student.level}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-2 text-right">{row.lessons}</td>
                        <td className="py-2 text-right font-semibold">{fmt(row.income)}</td>
                        <td
                          className={`py-2 text-right ${debt > 0 ? "font-semibold text-destructive" : "text-muted-foreground"}`}
                        >
                          {fmt(debt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold">{t("feat_report_days")}</h2>
            <Link
              to="/finances"
              className="text-xs font-semibold text-muted-foreground hover:text-accent"
            >
              {t("nav_finances")} →
            </Link>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {points
              .filter((point) => point.entries.length > 0)
              .map((point) => {
                const canceled = point.entries.filter((e) => e.status === "canceled").length;
                const absent = point.entries.filter((e) => e.status === "absent").length;
                const day = new Date(`${point.date}T12:00:00`);
                return (
                  <div
                    key={point.date}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border/60 px-4 py-2.5 text-sm"
                  >
                    <span className="min-w-0 truncate">
                      <span className="font-semibold">
                        {day.toLocaleDateString(locale, {
                          day: "numeric",
                          month: "short",
                          weekday: "short",
                        })}
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {point.entries.length} {plural.lessons(point.entries.length)}
                        {canceled ? ` · ${canceled} ${t("feat_canceled_count")}` : ""}
                        {absent ? ` · ${absent} ${t("feat_absent_count")}` : ""}
                      </span>
                    </span>
                    <span
                      className={
                        point.income > 0
                          ? "shrink-0 font-semibold text-accent"
                          : "shrink-0 text-muted-foreground"
                      }
                    >
                      {fmt(point.income)}
                    </span>
                  </div>
                );
              })}
            {points.every((point) => point.entries.length === 0) ? (
              <p className="text-sm text-muted-foreground">{t("feat_nothing")}</p>
            ) : null}
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-border/60 bg-surface/60 p-5">
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <AlertTriangle className="size-4 shrink-0 text-amber-400" />
            <span className="min-w-0 flex-1">
              CSV, .ics и бэкап выгружаются локально в браузере — без сервера и без потери данных.
            </span>
            <Link to="/settings" className="font-semibold text-accent">
              {t("nav_settings")} →
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
