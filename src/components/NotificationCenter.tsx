import { Link } from "@tanstack/react-router";
import { Bell, CalendarClock, CheckCheck, Newspaper, Sparkles, WalletCards, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/account";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { formatTimeInterval } from "@/lib/lesson-time";
import {
  buildNotificationAlerts,
  computeUnreadCounts,
  getLocalizedNews,
  loadReadNotificationIds,
  saveReadNotificationIds,
  type NotificationAlert,
  type NotificationTab,
} from "@/lib/notification-center";
import { useSubscription } from "@/lib/subscription";
import { useTutorData } from "@/lib/tutor-data";

export function NotificationCenter() {
  const { settings, t } = useSettings();
  const { account } = useAccount();
  const { activeStudents, now } = useTutorData();
  const { sub, daysLeft } = useSubscription();

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<NotificationTab>("alerts");
  const [readIds, setReadIds] = useState<Record<string, true>>({});
  const rootRef = useRef<HTMLDivElement>(null);

  const userId = account?.userId ?? null;
  const locale = LOCALES[settings.language];
  const cur = CURRENCY_SYMBOL[settings.currency];

  useEffect(() => {
    setReadIds(loadReadNotificationIds(userId));
  }, [userId]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const subscriptionExpiry =
    sub.plan !== "free" && !sub.lifetime && sub.expiresAt && daysLeft !== null && daysLeft <= 3
      ? { plan: sub.plan, daysLeft, expiresAt: sub.expiresAt }
      : null;

  const alerts = useMemo(
    () =>
      buildNotificationAlerts({
        students: activeStudents,
        now,
        subscriptionExpiry,
      }),
    [activeStudents, now, subscriptionExpiry],
  );

  const news = useMemo(() => getLocalizedNews(settings.language), [settings.language]);

  const { unreadAlerts, unreadNews, totalUnread } = useMemo(
    () => computeUnreadCounts({ alerts, news, readIds }),
    [alerts, news, readIds],
  );

  const markRead = (ids: string[]) => {
    setReadIds((prev) => {
      const next = { ...prev };
      for (const id of ids) next[id] = true;
      return saveReadNotificationIds(next, userId);
    });
  };

  const markAllRead = () => {
    markRead([...alerts.map((a) => a.id), ...news.map((n) => n.id)]);
  };

  const formatMoney = (amount: number) => `${amount.toLocaleString(locale)} ${cur}`;

  const renderAlertCopy = (
    alert: NotificationAlert,
  ): {
    category: string;
    title: string;
    detail: string;
    cta: string;
  } => {
    if (alert.kind === "subscription_expiring") {
      return {
        category: t("nc_badge_plan"),
        title: alert.planName,
        detail: t("nc_sub_expiring_msg")
          .replace("{plan}", alert.planName)
          .replace("{days}", String(alert.daysLeft)),
        cta: t("nc_open_premium"),
      };
    }

    if (
      alert.kind === "lesson_soon" ||
      alert.kind === "lesson_today" ||
      alert.kind === "lesson_tomorrow" ||
      alert.kind === "lesson_unmarked"
    ) {
      const interval = formatTimeInterval(alert.time, alert.durationMin);
      let timeText: string;
      if (alert.kind === "lesson_soon") {
        timeText =
          alert.minutesUntil !== null && alert.minutesUntil <= 1
            ? t("nc_lesson_soon_now")
            : `${t("nc_lesson_in_min").replace("{min}", String(alert.minutesUntil ?? 0))} · ${interval}`;
      } else if (alert.kind === "lesson_today") {
        timeText = t("nc_lesson_today_at").replace("{time}", interval);
      } else if (alert.kind === "lesson_tomorrow") {
        timeText = t("nc_lesson_tomorrow_at").replace("{time}", interval);
      } else {
        timeText = t("nc_lesson_unmarked").replace("{time}", interval);
      }

      return {
        category: t("nc_badge_lesson"),
        title: alert.studentName,
        detail: alert.subject ? `${timeText} · ${alert.subject}` : timeText,
        cta: t("nc_open_dashboard"),
      };
    }

    let payText: string;
    if (alert.kind === "payment_overdue") {
      payText = t("nc_pay_overdue_msg")
        .replace("{amount}", formatMoney(alert.amount))
        .replace("{days}", String(alert.daysOverdue));
    } else if (alert.kind === "payment_due_today") {
      payText = t("nc_pay_today_msg").replace("{amount}", formatMoney(alert.amount));
    } else if (alert.kind === "payment_partial") {
      payText = t("nc_pay_partial_msg").replace("{amount}", formatMoney(alert.amount));
    } else {
      payText = t("nc_pay_soon_msg")
        .replace("{days}", String(alert.daysUntil ?? 0))
        .replace("{amount}", formatMoney(alert.amount));
    }

    return {
      category: t("nc_badge_payment"),
      title: alert.studentName,
      detail: payText,
      cta: t("nc_open_finances"),
    };
  };

  const renderNewsDate = (isoDate: string) => {
    const parsed = new Date(`${isoDate}T12:00:00`);
    if (!Number.isFinite(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <Button
        type="button"
        size="icon"
        variant="outline"
        className="relative shrink-0 rounded-full"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t("nc_aria")}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={t("nc_title")}
      >
        <Bell className="size-4" />
        {totalUnread > 0 ? (
          <span
            data-testid="notif-bell-badge"
            className="pointer-events-none absolute -top-1 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold leading-none tabular-nums text-accent-foreground ring-2 ring-background"
          >
            {totalUnread > 9 ? "9+" : totalUnread}
          </span>
        ) : null}
      </Button>

      {open ? (
        <div
          role="dialog"
          aria-label={t("nc_title")}
          className="fixed inset-x-3 top-[3.75rem] z-50 overflow-hidden rounded-2xl border border-border bg-surface text-foreground ring-1 ring-foreground/15 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.65)] sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[24rem]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
            <h2 className="font-display text-sm font-bold tracking-tight">{t("nc_title")}</h2>
            <div className="flex items-center gap-1.5">
              {totalUnread > 0 ? (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold whitespace-nowrap text-accent transition-colors hover:bg-accent/10"
                >
                  <CheckCheck className="size-3.5" />
                  <span>{t("nc_mark_all")}</span>
                </button>
              ) : null}
              <button
                type="button"
                aria-label={t("mob_close")}
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          <div className="border-b border-border/60 px-4 py-2.5">
            <div
              role="tablist"
              aria-label={t("nc_title")}
              className="grid grid-cols-2 gap-1 rounded-xl bg-background/60 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "alerts"}
                onClick={() => setTab("alerts")}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === "alerts"
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{t("nc_tab_alerts")}</span>
                {unreadAlerts > 0 ? (
                  <span className="tabular-nums text-accent">· {unreadAlerts}</span>
                ) : null}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "news"}
                onClick={() => setTab("news")}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  tab === "news"
                    ? "bg-surface text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{t("nc_tab_news")}</span>
                {unreadNews > 0 ? (
                  <span className="tabular-nums text-accent">· {unreadNews}</span>
                ) : null}
              </button>
            </div>
          </div>

          <div className="max-h-[min(28rem,68vh)] overflow-y-auto pb-1.5">
            {tab === "alerts" ? (
              alerts.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <div className="mx-auto flex size-10 items-center justify-center rounded-full bg-accent/10 text-accent">
                    <CalendarClock className="size-5" />
                  </div>
                  <p className="mt-3 text-sm font-semibold">{t("nc_empty_alerts_title")}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{t("nc_empty_alerts_sub")}</p>
                  <Link
                    to="/students"
                    onClick={() => setOpen(false)}
                    className="mt-4 inline-flex items-center justify-center rounded-lg bg-accent px-4 py-2 text-xs font-semibold whitespace-nowrap text-accent-foreground transition-opacity hover:opacity-90"
                  >
                    {t("nc_go_students")}
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-border/60">
                  {alerts.map((alert) => {
                    const isRead = Boolean(readIds[alert.id]);
                    const copy = renderAlertCopy(alert);
                    const isPayment =
                      alert.kind === "payment_overdue" ||
                      alert.kind === "payment_due_today" ||
                      alert.kind === "payment_partial" ||
                      alert.kind === "payment_soon";
                    const Icon =
                      alert.kind === "subscription_expiring"
                        ? Sparkles
                        : isPayment
                          ? WalletCards
                          : CalendarClock;
                    const iconColor =
                      alert.kind === "payment_overdue"
                        ? "bg-destructive/15 text-destructive"
                        : alert.urgency === "high"
                          ? "bg-amber-500/15 text-amber-500"
                          : "bg-accent/12 text-accent";

                    return (
                      <li key={alert.id} className={isRead ? "opacity-70" : undefined}>
                        <Link
                          to={alert.href}
                          onClick={() => {
                            markRead([alert.id]);
                            setOpen(false);
                          }}
                          className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-background/50"
                        >
                          <div
                            className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ${iconColor}`}
                          >
                            <Icon className="size-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                              <span className="truncate font-medium">{copy.category}</span>
                              <span className="shrink-0 font-semibold text-accent">{copy.cta}</span>
                            </div>
                            <div className="mt-0.5 truncate text-sm font-semibold text-foreground">
                              {copy.title}
                            </div>
                            <div className="mt-0.5 text-xs leading-relaxed tabular-nums text-muted-foreground">
                              {copy.detail}
                            </div>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )
            ) : (
              <ul className="divide-y divide-border/60">
                {news.map((item) => {
                  const isRead = Boolean(readIds[item.id]);
                  return (
                    <li
                      key={item.id}
                      className={`px-4 py-3.5 transition-colors hover:bg-background/40 ${
                        isRead ? "opacity-75" : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent/12 text-accent">
                          <Newspaper className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
                            <span>{renderNewsDate(item.publishedAt)}</span>
                            {!isRead ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-accent">
                                  {t("nc_tab_news")}
                                </span>
                              </>
                            ) : null}
                          </div>
                          <h3 className="mt-1 text-sm font-semibold text-foreground">
                            {item.title}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {item.body}
                          </p>
                          {item.href && item.cta ? (
                            <Link
                              to={item.href}
                              onClick={() => {
                                markRead([item.id]);
                                setOpen(false);
                              }}
                              className="mt-2 inline-flex items-center text-xs font-semibold text-accent hover:underline"
                            >
                              {item.cta} →
                            </Link>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
