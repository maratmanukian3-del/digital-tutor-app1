import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  FolderOpen,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
  WalletCards,
} from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";

import { SEO } from "@/components/SEO";
import { LOCALES, useSettings, type Language } from "@/lib/app-settings";
import { buildGoogleCalendarUrl } from "@/lib/calendar-export";
import { currencySymbol } from "@/lib/currencies";
import { formatTimeInterval } from "@/lib/lesson-time";
import { ROUTE_SEO } from "@/lib/seo";
import { decodeStudentPortal, type StudentPortalSnapshot } from "@/lib/student-portal";

export const Route = createFileRoute("/s")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Кабинет ученика — Digital Tutor" },
      {
        name: "description",
        content: "Ближайшие уроки, домашнее задание и состояние оплаты.",
      },
      { property: "og:title", content: "Кабинет ученика — Digital Tutor" },
      { property: "og:description", content: "Персональный кабинет ученика и родителя." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StudentPortalPage,
});

const LANG_OPTIONS: { id: Language; label: string }[] = [
  { id: "ru", label: "RU" },
  { id: "uk", label: "UK" },
  { id: "en", label: "EN" },
  { id: "zh", label: "ZH" },
  { id: "fr", label: "FR" },
  { id: "es", label: "ES" },
  { id: "de", label: "DE" },
];

function renderTextWithLinks(text: string) {
  const urlPattern = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlPattern);
  return parts.map((part, idx) => {
    if (/^https?:\/\/[^\s]+$/i.test(part)) {
      return (
        <a
          key={`${idx}-${part}`}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 break-all font-medium text-accent underline underline-offset-2 hover:opacity-85"
        >
          <span>{part}</span>
          <ExternalLink className="inline size-3 shrink-0" />
        </a>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function StudentPortalPage() {
  const { settings, update: updateSettings, t } = useSettings();

  const [snapshot, setSnapshot] = useState<StudentPortalSnapshot | null>(() =>
    typeof window === "undefined" ? null : decodeStudentPortal(window.location.hash),
  );
  const [liveStatus, setLiveStatus] = useState<"idle" | "checking" | "live" | "revoked">("idle");
  const [appliedInitialLang, setAppliedInitialLang] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onHash = () => setSnapshot(decodeStudentPortal(window.location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (appliedInitialLang || !snapshot?.lang) return;
    setAppliedInitialLang(true);
    if (snapshot.lang !== settings.language) {
      updateSettings({ language: snapshot.lang });
    }
  }, [appliedInitialLang, snapshot?.lang, settings.language, updateSettings]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const uid = (params.get("u") ?? snapshot?.uid ?? "").trim();
    const sid = (params.get("s") ?? snapshot?.sid ?? "").trim();
    const token = (params.get("k") ?? snapshot?.k ?? "").trim();
    if (!uid || !sid || !token) return;

    let cancelled = false;
    setLiveStatus("checking");

    void fetch(
      `/api/student-portal?u=${encodeURIComponent(uid)}&s=${encodeURIComponent(sid)}&k=${encodeURIComponent(token)}`,
      { cache: "no-store" },
    )
      .then(async (res) => {
        if (cancelled) return;
        const body = (await res.json().catch(() => null)) as {
          ok?: boolean;
          reason?: string;
          snapshot?: StudentPortalSnapshot;
        } | null;
        if (res.status === 403 || body?.reason === "revoked") {
          setLiveStatus("revoked");
          return;
        }
        if (res.ok && body?.ok && body.snapshot) {
          setSnapshot(body.snapshot);
          setLiveStatus("live");
        } else {
          setLiveStatus("idle");
        }
      })
      .catch(() => {
        if (!cancelled) setLiveStatus("idle");
      });

    return () => {
      cancelled = true;
    };
  }, [snapshot?.uid, snapshot?.sid, snapshot?.k]);

  const locale = LOCALES[settings.language];
  const seo = ROUTE_SEO.s[settings.language];
  const cur = snapshot ? currencySymbol(snapshot.cur) : "₴";
  const formatMoney = (amount: number) => `${amount.toLocaleString(locale)} ${cur}`;

  const formatLessonDate = (isoDate: string) => {
    const parsed = new Date(`${isoDate}T12:00:00`);
    if (!Number.isFinite(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString(locale, {
      weekday: "short",
      day: "numeric",
      month: "long",
    });
  };

  const formatShortDate = (isoDate: string | null | undefined) => {
    if (!isoDate) return "—";
    const parsed = new Date(`${isoDate.slice(0, 10)}T12:00:00`);
    if (!Number.isFinite(parsed.getTime())) return isoDate;
    return parsed.toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const nextLesson = useMemo(() => snapshot?.ul[0] ?? null, [snapshot]);
  const isRevoked = liveStatus === "revoked" || snapshot?.en === false;
  const pageTitle = snapshot && !isRevoked ? `${snapshot.sn} — ${t("sp_page_kicker")}` : seo.title;

  const paymentStatusMeta = useMemo(() => {
    if (!snapshot) return null;
    if (snapshot.pay.status === "paid") {
      return {
        label: t("sp_pay_paid"),
        tone: "text-emerald-600 dark:text-emerald-400",
        bar: "bg-emerald-500",
      };
    }
    if (snapshot.pay.status === "overdue") {
      return {
        label: t("sp_pay_overdue").replace("{n}", String(snapshot.pay.daysOverdue)),
        tone: "text-destructive",
        bar: "bg-destructive",
      };
    }
    if (snapshot.pay.status === "partial") {
      return {
        label: t("sp_pay_partial"),
        tone: "text-amber-600 dark:text-amber-400",
        bar: "bg-amber-500",
      };
    }
    return {
      label: t("sp_pay_due"),
      tone: "text-accent",
      bar: "bg-accent",
    };
  }, [snapshot, t]);

  const paymentProgress = useMemo(() => {
    if (!snapshot || snapshot.pay.amt <= 0) return snapshot?.pay.debt === 0 ? 100 : 0;
    return Math.min(100, Math.max(0, Math.round((snapshot.pay.paid / snapshot.pay.amt) * 100)));
  }, [snapshot]);

  return (
    <div className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-6 sm:py-10">
      <SEO title={pageTitle} description={seo.description} path="/s" noIndex />

      <div className="mx-auto max-w-3xl">
        <header className="flex items-center justify-between gap-4 border-b border-border/60 pb-4">
          <Link
            to="/"
            className="font-display text-base font-extrabold tracking-tight whitespace-nowrap shrink-0 hover:opacity-85"
          >
            Digital Tutor
          </Link>

          <div className="flex items-center gap-1 rounded-lg bg-surface p-1 ring-1 ring-border/70">
            {LANG_OPTIONS.map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => updateSettings({ language: lang.id })}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  settings.language === lang.id
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </header>

        <main className="mt-8">
          {isRevoked ? (
            <section className="mx-auto max-w-md rounded-2xl bg-surface p-8 text-center ring-1 ring-border">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <Lock className="size-5" />
              </div>
              <h1 className="mt-4 font-display text-xl font-bold">{t("sp_revoked_title")}</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("sp_revoked_sub")}
              </p>
            </section>
          ) : !snapshot && liveStatus === "checking" ? (
            <section className="mx-auto max-w-md rounded-2xl bg-surface p-8 text-center ring-1 ring-border">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent">
                <Clock className="size-5 animate-spin" />
              </div>
              <p className="mt-4 text-sm font-medium text-muted-foreground">{t("sp_syncing")}</p>
            </section>
          ) : !snapshot ? (
            <section className="mx-auto max-w-md rounded-2xl bg-surface p-8 text-center ring-1 ring-border">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-accent/10 text-accent">
                <ShieldAlert className="size-5" />
              </div>
              <h1 className="mt-4 font-display text-xl font-bold">{t("sp_invalid_title")}</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("sp_invalid_sub")}
              </p>
            </section>
          ) : (
            <>
              <section className="animate-rise">
                <p className="text-xs font-medium text-muted-foreground">
                  {[t("sp_page_kicker"), snapshot.lv].filter(Boolean).join(" · ")}
                </p>
                <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
                  {snapshot.sn}
                </h1>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <span>
                    {t("sp_tutor_label")}:{" "}
                    <strong className="font-semibold text-foreground">{snapshot.tn}</strong>
                  </span>
                  {snapshot.ts ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{snapshot.ts}</span>
                    </>
                  ) : null}
                  {liveStatus === "checking" ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-xs text-muted-foreground">{t("sp_syncing")}</span>
                    </>
                  ) : null}
                </div>
              </section>

              {/* Single-elevation 3-metric overview */}
              <section className="animate-rise mt-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-surface p-5 ring-1 ring-border">
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <CalendarClock className="size-4 text-accent" />
                    <span>{t("sp_next_lesson")}</span>
                  </div>
                  <div className="mt-2.5 font-display text-xl font-extrabold tabular-nums">
                    {nextLesson ? formatTimeInterval(nextLesson.time, snapshot.dur) : "—"}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {nextLesson ? formatLessonDate(nextLesson.date) : t("sp_lessons_empty")}
                  </div>
                </div>

                <div className="rounded-2xl bg-surface p-5 ring-1 ring-border">
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <BookOpen className="size-4 text-accent" />
                    <span>{t("sp_hw_title")}</span>
                  </div>
                  <div className="mt-2.5 font-display text-xl font-extrabold">
                    {snapshot.hw.trim() ? (snapshot.hws ? t("sp_hw_done") : t("sp_hw_todo")) : "—"}
                  </div>
                  <div className="mt-1 text-xs tabular-nums text-muted-foreground">
                    {snapshot.hwd
                      ? `${t("sp_hw_due")}: ${formatShortDate(snapshot.hwd)}`
                      : t("sp_hw_none")}
                  </div>
                </div>

                <div className="rounded-2xl bg-surface p-5 ring-1 ring-border">
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <WalletCards className="size-4 text-accent" />
                    <span>{t("sp_pay_left")}</span>
                  </div>
                  <div className="mt-2.5 font-display text-xl font-extrabold tabular-nums">
                    {formatMoney(snapshot.pay.debt)}
                  </div>
                  <div className={`mt-1 text-xs font-semibold ${paymentStatusMeta?.tone ?? ""}`}>
                    {paymentStatusMeta?.label}
                  </div>
                </div>
              </section>

              {/* Upcoming Lessons */}
              <section className="animate-rise mt-6 rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-lg font-bold">{t("sp_lessons_title")}</h2>
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    {snapshot.ul.length}
                  </span>
                </div>

                {snapshot.ul.length === 0 ? (
                  <p className="mt-4 text-sm text-muted-foreground">{t("sp_lessons_empty")}</p>
                ) : (
                  <ul className="mt-4 divide-y divide-border/60">
                    {snapshot.ul.map((lesson) => {
                      const gcalUrl = buildGoogleCalendarUrl({
                        title: snapshot.lv
                          ? `${snapshot.lv} — ${snapshot.tn}`
                          : `${t("sp_page_kicker")} — ${snapshot.tn}`,
                        dateIso: lesson.date,
                        time: lesson.time,
                        durationMin: snapshot.dur,
                        details: snapshot.hw || undefined,
                      });
                      return (
                        <li
                          key={`${lesson.date}-${lesson.time}`}
                          className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="inline-flex min-w-[6.75rem] shrink-0 items-center justify-center rounded-lg bg-accent/10 px-2.5 py-1.5 font-mono text-sm font-bold whitespace-nowrap tabular-nums text-accent">
                              {formatTimeInterval(lesson.time, snapshot.dur)}
                            </span>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold capitalize text-foreground">
                                {formatLessonDate(lesson.date)}
                              </div>
                              {lesson.rescheduledFrom ? (
                                <div className="text-xs text-muted-foreground">
                                  {t("sp_rescheduled_from").replace(
                                    "{date}",
                                    formatShortDate(lesson.rescheduledFrom),
                                  )}
                                </div>
                              ) : null}
                            </div>
                          </div>

                          <a
                            href={gcalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border/80 px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:border-accent/50 hover:text-accent max-sm:ml-auto"
                          >
                            <CalendarPlus className="size-3.5" />
                            <span>{t("sp_add_gcal")}</span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Homework & Materials */}
              <section className="animate-rise mt-6 rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold">{t("sp_hw_title")}</h2>
                  {snapshot.hw.trim() ? (
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        snapshot.hws
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {snapshot.hws ? (
                        <CheckCircle2 className="size-4" />
                      ) : (
                        <Clock className="size-4" />
                      )}
                      <span>{snapshot.hws ? t("sp_hw_done") : t("sp_hw_todo")}</span>
                    </span>
                  ) : null}
                </div>

                {snapshot.hw.trim() ? (
                  <div className="mt-3">
                    {snapshot.hwd ? (
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {t("sp_hw_due")}: {formatShortDate(snapshot.hwd)}
                      </p>
                    ) : null}
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                      {renderTextWithLinks(snapshot.hw)}
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-muted-foreground">{t("sp_hw_none")}</p>
                )}

                <div className="mt-6 border-t border-border/60 pt-5">
                  <div className="flex items-center gap-2">
                    <FolderOpen className="size-4 text-accent" />
                    <h3 className="text-sm font-bold">{t("sp_materials_title")}</h3>
                  </div>
                  {snapshot.mat?.trim() ? (
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                      {renderTextWithLinks(snapshot.mat)}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-muted-foreground">{t("sp_materials_empty")}</p>
                  )}
                </div>
              </section>

              {/* Payments & Balance */}
              <section className="animate-rise mt-6 rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-bold">{t("sp_pay_title")}</h2>
                  <span className={`text-xs font-semibold ${paymentStatusMeta?.tone ?? ""}`}>
                    {paymentStatusMeta?.label}
                  </span>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground tabular-nums">
                    <span>
                      {t("sp_pay_paid_sum")}: {formatMoney(snapshot.pay.paid)}
                    </span>
                    <span>
                      {t("sp_pay_period_sum")}: {formatMoney(snapshot.pay.amt)}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={paymentProgress}
                    aria-label={t("sp_pay_title")}
                    className="h-2 w-full overflow-hidden rounded-full bg-background/80"
                  >
                    <div
                      className={`h-full transition-all ${paymentStatusMeta?.bar ?? "bg-accent"}`}
                      style={{ width: `${paymentProgress}%` }}
                    />
                  </div>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border/60 pt-4 text-sm sm:grid-cols-3">
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("sp_pay_left")}</dt>
                    <dd className="mt-1 font-display text-base font-bold tabular-nums">
                      {formatMoney(snapshot.pay.debt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("sp_pay_next_due")}</dt>
                    <dd className="mt-1 font-semibold tabular-nums">
                      {formatShortDate(snapshot.pay.due)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("sp_pay_lesson_price")}</dt>
                    <dd className="mt-1 font-semibold tabular-nums">
                      {formatMoney(snapshot.pay.price)}
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Tutor Contacts & Footer */}
              <footer className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-6 text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="font-semibold text-foreground">{snapshot.tn}</span>
                  {snapshot.tp ? (
                    <a
                      href={`tel:${snapshot.tp}`}
                      className="inline-flex items-center gap-1 hover:text-accent"
                    >
                      <Phone className="size-3.5" />
                      <span className="tabular-nums">{snapshot.tp}</span>
                    </a>
                  ) : null}
                  {snapshot.te ? (
                    <a
                      href={`mailto:${snapshot.te}`}
                      className="inline-flex items-center gap-1 hover:text-accent"
                    >
                      <Mail className="size-3.5" />
                      <span>{snapshot.te}</span>
                    </a>
                  ) : null}
                </div>
                <span className="tabular-nums">
                  {t("sp_updated")}: {formatShortDate(snapshot.upd)}
                </span>
              </footer>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
