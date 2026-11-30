import { Link } from "@tanstack/react-router";
import { CalendarRange, Check, History, Lock, Pencil, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { DatePickerField, formatIsoToDisplay } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { financeCopy } from "@/lib/finance-copy";
import {
  filterStudentPayments,
  iso,
  money,
  type PaymentHistoryPreset,
  type PaymentRecord,
  type Student,
} from "@/lib/tutor-data";

type Props = {
  student: Student | null;
  isPro: boolean;
  now: Date;
  onOpenChange: (open: boolean) => void;
  onUpdatePayment: (
    studentId: string,
    paymentId: string,
    patch: { amount?: number; date?: string; note?: string },
  ) => void;
  onRemovePayment: (studentId: string, paymentId: string) => void;
  onClearStudentHistory: (studentId: string) => void;
};

export function StudentPaymentHistoryDialog({
  student,
  isPro,
  now,
  onOpenChange,
  onUpdatePayment,
  onRemovePayment,
  onClearStudentHistory,
}: Props) {
  const { t, settings } = useSettings();
  const fc = financeCopy(settings.language);
  const [preset, setPreset] = useState<PaymentHistoryPreset>("all");
  const [customFrom, setCustomFrom] = useState(() =>
    iso(new Date(now.getFullYear(), now.getMonth(), 1)),
  );
  const [customTo, setCustomTo] = useState(() => iso(now));
  const [confirmClear, setConfirmClear] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editNote, setEditNote] = useState("");

  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];

  useEffect(() => {
    setPreset("all");
    setCustomFrom(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
    setCustomTo(iso(now));
    setConfirmClear(false);
    setEditingId(null);
  }, [student?.id, now]);

  const startEdit = (entry: PaymentRecord) => {
    setEditingId(entry.id);
    setEditAmount(String(entry.amount));
    setEditDate(entry.date.slice(0, 10));
    setEditNote(entry.note ?? "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditAmount("");
    setEditDate("");
    setEditNote("");
  };

  const handleSaveEdit = (e: React.FormEvent, studentId: string, paymentId: string) => {
    e.preventDefault();
    const parsed = money(Number(editAmount));
    if (parsed <= 0) return;
    onUpdatePayment(studentId, paymentId, {
      amount: parsed,
      date: editDate,
      note: editNote,
    });
    toast.success(fc.paymentUpdatedToast);
    cancelEdit();
  };

  const filtered = useMemo(() => {
    if (!student) {
      return { records: [], totalAmount: 0, fromIso: null, toIso: null };
    }
    return filterStudentPayments(student, preset, customFrom, customTo, now);
  }, [student, preset, customFrom, customTo, now]);

  const presetOptions: { id: PaymentHistoryPreset; label: string }[] = [
    { id: "all", label: t("pay_hist_period_all") },
    { id: "this_month", label: t("pay_hist_period_month") },
    { id: "last_month", label: t("pay_hist_period_prev") },
    { id: "custom", label: t("pay_hist_period_custom") },
  ];

  const totalRecordsCount = student?.paymentHistory?.length ?? 0;

  return (
    <Dialog open={Boolean(student)} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[88vh] w-[calc(100vw-1.5rem)] max-w-lg overflow-y-auto rounded-2xl border-border bg-surface p-4 text-foreground sm:p-6"
      >
        {student ? (
          <>
            <DialogHeader className="pr-8 text-left">
              <DialogTitle className="flex items-center gap-2 font-display text-base font-bold sm:text-lg">
                <History className="size-4 shrink-0 text-accent" />
                <span className="truncate">
                  {t("pay_hist_modal_title").replace("{name}", student.name)}
                </span>
              </DialogTitle>
            </DialogHeader>

            {isPro ? (
              <div className="space-y-4">
                <div className="flex min-w-0 max-w-full flex-wrap gap-1.5">
                  {presetOptions.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPreset(item.id)}
                      className={`min-h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${
                        preset === item.id
                          ? "border-accent bg-accent text-accent-foreground"
                          : "border-border bg-background/60 text-muted-foreground hover:border-accent/50 hover:text-foreground"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {preset === "custom" ? (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t("rep_from")}
                      </label>
                      <DatePickerField
                        ariaLabel={t("rep_from")}
                        placeholder={t("dp_placeholder")}
                        value={customFrom}
                        onChange={(v) => setCustomFrom(v)}
                      />
                    </div>
                    <div className="min-w-0">
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {t("rep_to")}
                      </label>
                      <DatePickerField
                        ariaLabel={t("rep_to")}
                        placeholder={t("dp_placeholder")}
                        value={customTo}
                        onChange={(v) => setCustomTo(v)}
                      />
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/50 px-3.5 py-2.5">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CalendarRange className="size-3.5 text-accent" />
                    <span>{t("pay_hist_period_total")}:</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-base font-bold tabular-nums text-accent">
                      {filtered.totalAmount.toLocaleString(locale)} {cur}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({filtered.records.length})
                    </span>
                  </div>
                </div>

                {filtered.records.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border/70 px-4 py-6 text-center text-xs text-muted-foreground">
                    {totalRecordsCount === 0
                      ? t("pay_history_empty_short")
                      : t("pay_hist_period_empty")}
                  </p>
                ) : (
                  <ul className="divide-y divide-border/50 rounded-xl border border-border/60 bg-background/40 px-3.5">
                    {filtered.records.map((entry) => {
                      const isEditing = editingId === entry.id;
                      const parsedEdit = money(Number(editAmount));
                      return (
                        <li key={entry.id} className="py-2.5 text-xs sm:text-sm">
                          {isEditing ? (
                            <form
                              onSubmit={(e) => handleSaveEdit(e, student.id, entry.id)}
                              className="space-y-2"
                            >
                              <div className="grid gap-2 sm:grid-cols-2">
                                <input
                                  type="number"
                                  min={0.5}
                                  step="0.5"
                                  inputMode="decimal"
                                  aria-label={t("pay_amount_partial")}
                                  placeholder={fc.payInputPlaceholder.replace("{cur}", cur)}
                                  value={editAmount}
                                  onChange={(e) => setEditAmount(e.target.value)}
                                  className="w-full rounded-lg border border-border bg-background/80 px-2.5 py-1.5 text-xs font-semibold tabular-nums outline-none focus:border-accent"
                                />
                                <DatePickerField
                                  ariaLabel={t("pay_date_label")}
                                  placeholder={t("dp_placeholder")}
                                  value={editDate}
                                  onChange={(v) => setEditDate(v)}
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  aria-label={t("pay_note_label")}
                                  placeholder={t("pay_note_ph")}
                                  value={editNote}
                                  onChange={(e) => setEditNote(e.target.value)}
                                  className="min-w-0 flex-1 rounded-lg border border-border bg-background/80 px-2.5 py-1.5 text-xs outline-none focus:border-accent"
                                />
                                <Button
                                  type="submit"
                                  size="sm"
                                  disabled={parsedEdit <= 0}
                                  className="h-7 rounded-lg bg-accent px-2.5 text-xs font-bold text-accent-foreground"
                                >
                                  <Check className="mr-1 size-3" />
                                  {fc.saveEditBtn}
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={cancelEdit}
                                  aria-label={fc.cancelEditBtn}
                                  className="h-7 rounded-lg px-2 text-xs text-muted-foreground"
                                >
                                  <X className="size-3.5" />
                                </Button>
                              </div>
                            </form>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="font-bold tabular-nums text-accent">
                                  +{entry.amount.toLocaleString(locale)} {cur}
                                </span>
                                <span className="tabular-nums text-muted-foreground">
                                  · {formatIsoToDisplay(entry.date)}
                                </span>
                                {entry.note ? (
                                  <span className="truncate text-muted-foreground">
                                    · {entry.note}
                                  </span>
                                ) : null}
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEdit(entry)}
                                  aria-label={`${fc.editPaymentBtn} ${student.name} ${entry.amount} ${formatIsoToDisplay(entry.date)}`}
                                  title={fc.editPaymentBtn}
                                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent/15 hover:text-accent"
                                >
                                  <Pencil className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onRemovePayment(student.id, entry.id);
                                    toast.success(t("pay_removed_toast"));
                                  }}
                                  aria-label={`${t("delete")} ${student.name} ${entry.amount} ${formatIsoToDisplay(entry.date)}`}
                                  title={fc.deletePaymentBtn}
                                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                                >
                                  <Trash2 className="size-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {totalRecordsCount > 0 ? (
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border/50 pt-3">
                    {confirmClear ? (
                      <>
                        <span className="text-xs text-muted-foreground">
                          {t("pay_clear_student_confirm")}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => {
                            onClearStudentHistory(student.id);
                            setConfirmClear(false);
                            toast.success(t("pay_cleared_toast"));
                          }}
                          className="h-7 rounded-full px-3 text-xs"
                        >
                          {t("pay_clear_yes")}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmClear(false)}
                          className="h-7 rounded-full px-3 text-xs text-muted-foreground"
                        >
                          {t("cancel")}
                        </Button>
                      </>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmClear(true)}
                        className="h-8 gap-1.5 rounded-full px-3 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                        <span>{t("pay_clear_history")}</span>
                      </Button>
                    )}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="space-y-4 rounded-xl border border-dashed border-accent/40 bg-background/50 p-4">
                <div className="flex items-start gap-3">
                  <div className="rounded-full bg-accent/15 p-2 text-accent">
                    <Lock className="size-4" />
                  </div>
                  <div className="space-y-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    <p className="font-semibold text-foreground">Premium Pro</p>
                    <p>{t("pay_hist_pro_locked")}</p>
                  </div>
                </div>
                <Button
                  asChild
                  size="sm"
                  className="w-full rounded-full bg-accent text-xs font-semibold text-accent-foreground hover:opacity-90"
                >
                  <Link to="/premium" onClick={() => onOpenChange(false)}>
                    {t("pay_pro_cta")}
                  </Link>
                </Button>
              </div>
            )}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
