import { Check, Plus, Trash2, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { DatePickerField, formatIsoToDisplay } from "@/components/ui/date-picker";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import {
  iso,
  money,
  paidForCycle,
  paymentAmount,
  remainingPayment,
  type Student,
} from "@/lib/tutor-data";

const inputClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm outline-none focus:border-accent";

export function PaymentHistoryDialog({
  student,
  now,
  onOpenChange,
  onAddPayment,
  onRemovePayment,
}: {
  student: Student | null;
  now: Date;
  onOpenChange: (open: boolean) => void;
  onAddPayment: (id: string, amount: number, date?: string, note?: string) => void;
  onRemovePayment: (id: string, paymentId: string) => void;
}) {
  const { t, settings } = useSettings();
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];

  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => iso(now));
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!student) return;
    const remaining = remainingPayment(student, now);
    const expected = paymentAmount(student);
    const initial = remaining > 0 ? remaining : expected;
    setAmount(initial > 0 ? String(initial) : "");
    setDate(iso(now));
    setNote("");
  }, [student?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!student) return null;

  const expected = paymentAmount(student);
  const paid = paidForCycle(student, now);
  const remaining = remainingPayment(student, now);
  const history = student.paymentHistory ?? [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = money(Number(amount));
    if (num <= 0) return;
    onAddPayment(student.id, num, date || iso(now), note);
    toast.success(t("pay_added_toast"));
    const nextRemaining = Math.max(0, Math.round((remaining - num) * 100) / 100);
    setAmount(nextRemaining > 0 ? String(nextRemaining) : "");
    setNote("");
  };

  return (
    <Dialog open={Boolean(student)} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[92vh] w-[calc(100vw-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold">
            <Wallet className="size-4 text-accent" />
            <span className="truncate">{student.name}</span>
          </DialogTitle>
          <p className="text-xs text-muted-foreground">{t("pay_history")}</p>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-border/60 bg-background/50 p-3">
            <div className="text-[11px] font-medium text-muted-foreground">{t("pay_amount")}</div>
            <div className="mt-1 font-display text-sm font-bold tabular-nums">
              {expected.toLocaleString(locale)} {cur}
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-background/50 p-3">
            <div className="text-[11px] font-medium text-muted-foreground">{t("pay_paid")}</div>
            <div className="mt-1 font-display text-sm font-bold tabular-nums text-accent">
              {paid.toLocaleString(locale)} {cur}
            </div>
          </div>
          <div className="rounded-xl border border-border/60 bg-background/50 p-3">
            <div className="text-[11px] font-medium text-muted-foreground">
              {t("pay_remaining")}
            </div>
            <div
              className={`mt-1 font-display text-sm font-bold tabular-nums ${
                remaining > 0 ? "text-foreground" : "text-accent"
              }`}
            >
              {remaining.toLocaleString(locale)} {cur}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-xl border border-border/60 bg-background/40 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("pay_amount_partial")} ({cur})
            </span>
            {expected > 0 ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAmount(String(money(expected / 2)))}
                  className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                >
                  {t("pay_fill_half")}
                </button>
                <button
                  type="button"
                  onClick={() => setAmount(String(remaining > 0 ? remaining : expected))}
                  className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                >
                  {t("pay_fill_rest")}
                </button>
              </div>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <input
                type="number"
                min={0.5}
                step="0.5"
                required
                aria-label={t("pay_amount_partial")}
                placeholder="0"
                className={inputClass}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div>
              <DatePickerField
                ariaLabel={t("pay_date_label")}
                placeholder={t("dp_placeholder")}
                value={date}
                onChange={(v) => setDate(v)}
              />
            </div>
          </div>

          <input
            type="text"
            aria-label={t("pay_note_label")}
            placeholder={t("pay_note_ph")}
            className={inputClass}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <button
            type="submit"
            disabled={!amount || money(Number(amount)) <= 0}
            className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-bold text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-45"
          >
            <Plus className="size-3.5" />
            {t("pay_add_payment")}
          </button>
        </form>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {t("pay_history")} ({history.length})
          </h3>
          {history.length === 0 ? (
            <p className="mt-2.5 rounded-xl border border-dashed border-border/70 px-4 py-4 text-xs text-muted-foreground">
              {t("pay_history_empty")}
            </p>
          ) : (
            <ul className="mt-2.5 divide-y divide-border/60 rounded-xl border border-border/60 bg-background/40 px-3.5">
              {history.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <Check className="size-3.5 shrink-0 text-accent" />
                      <span className="font-semibold tabular-nums">
                        {formatIsoToDisplay(entry.date)}
                      </span>
                      {entry.note ? (
                        <span className="truncate text-muted-foreground">· {entry.note}</span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-display text-sm font-bold tabular-nums text-accent">
                      +{entry.amount.toLocaleString(locale)} {cur}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onRemovePayment(student.id, entry.id);
                        toast.success(t("pay_removed_toast"));
                      }}
                      aria-label={`${t("delete")} ${formatIsoToDisplay(entry.date)}`}
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
