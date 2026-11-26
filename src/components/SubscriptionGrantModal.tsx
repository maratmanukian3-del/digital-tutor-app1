import { Link } from "@tanstack/react-router";
import { CalendarRange, CheckCircle2, Crown, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatGrantedDurationLabel,
  formatGrantedPeriodRange,
  type PlanId,
} from "@/lib/admin-logic";
import { useSettings } from "@/lib/app-settings";
import { useSubscription } from "@/lib/subscription";

function planTitle(plan: PlanId) {
  if (plan === "pro") return "Premium Pro";
  if (plan === "premium") return "Premium";
  return "Free";
}

function planPerks(plan: PlanId, t: (key: string) => string): string[] {
  if (plan === "pro") {
    return [t("sub_perk_pro_1"), t("sub_perk_pro_2"), t("sub_perk_pro_3")];
  }
  return [t("sub_perk_prem_1"), t("sub_perk_prem_2"), t("sub_perk_prem_3")];
}

export function SubscriptionGrantModal() {
  const { adminNotice, dismissAdminNotice } = useSubscription();
  const { t } = useSettings();

  if (!adminNotice) return null;

  const planName = planTitle(adminNotice.plan);
  const durationLabel = formatGrantedDurationLabel(adminNotice, t);
  const periodRange = formatGrantedPeriodRange(adminNotice, t);
  const perks = planPerks(adminNotice.plan, t);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) dismissAdminNotice();
      }}
    >
      <DialogContent
        data-testid="subscription-grant-modal"
        className="w-[calc(100vw-2rem)] max-w-md rounded-3xl border border-accent/40 bg-surface p-6 text-foreground shadow-2xl sm:p-7"
      >
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="mx-auto mb-2 flex size-14 items-center justify-center rounded-full bg-accent/15 text-accent ring-1 ring-accent/35">
            <Crown className="size-7" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-accent">
            <Sparkles className="size-3" />
            {planName}
          </div>
          <DialogTitle className="pt-2 font-display text-2xl font-extrabold tracking-tight">
            {t("sub_modal_congrats")}
          </DialogTitle>
          <DialogDescription className="pt-1 text-sm leading-relaxed text-muted-foreground">
            {t("sub_modal_received")} <span className="font-bold text-foreground">{planName}</span>
            {durationLabel ? (
              <>
                {" "}
                <span className="font-semibold text-accent">{durationLabel}</span>
              </>
            ) : null}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-2xl border border-accent/30 bg-background/70 px-4 py-3.5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            <CalendarRange className="size-3.5 text-accent" />
            {t("sub_modal_period")}
          </div>
          <div
            data-testid="subscription-grant-period"
            className="mt-1 font-display text-lg font-extrabold tracking-wide tabular-nums text-foreground"
          >
            {periodRange}
          </div>
        </div>

        <ul className="space-y-2 rounded-2xl border border-border/70 bg-background/40 p-3.5 text-xs text-muted-foreground">
          {perks.map((perk) => (
            <li key={perk} className="flex items-center gap-2">
              <CheckCircle2 className="size-4 shrink-0 text-accent" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <div className="mt-1 flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            onClick={dismissAdminNotice}
            className="flex-1 rounded-full bg-accent font-bold text-accent-foreground hover:bg-accent/90"
          >
            {t("sub_modal_ok")}
          </Button>
          <Button asChild variant="outline" onClick={dismissAdminNotice} className="rounded-full">
            <Link to="/premium">{t("sub_modal_more")}</Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
