import { Link } from "@tanstack/react-router";
import { AlertTriangle, X } from "lucide-react";

import { LOCALES, useSettings } from "@/lib/app-settings";
import { useSubscription } from "@/lib/subscription";

function planTitle(plan: "free" | "premium" | "pro") {
  if (plan === "pro") return "Premium Pro";
  if (plan === "premium") return "Premium";
  return "Free";
}

export function SubscriptionNoticeBanner({
  showPremiumLink = true,
}: {
  showPremiumLink?: boolean;
}) {
  const { settings, t } = useSettings();
  const locale = LOCALES[settings.language];
  const { expiryNotice, dismissExpiryNotice } = useSubscription();

  if (!expiryNotice) return null;

  const formattedDate = new Date(expiryNotice.expiresAt).toLocaleDateString(locale);

  return (
    <div className="mb-6 space-y-3">
      <div
        role="status"
        className="animate-rise flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
            <AlertTriangle className="size-4" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-foreground">
              {t("sub_expiring_title")
                .replace("{plan}", planTitle(expiryNotice.plan))
                .replace("{days}", String(expiryNotice.daysLeft))}
            </div>
            <div className="text-xs text-muted-foreground">
              {t("sub_expiring_until").replace("{date}", formattedDate)}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {showPremiumLink ? (
            <Link
              to="/premium"
              className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground hover:border-accent"
            >
              {t("sub_expiring_plans")}
            </Link>
          ) : null}
          <button
            type="button"
            aria-label={t("sub_expiring_dismiss")}
            onClick={dismissExpiryNotice}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-background/50 hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
