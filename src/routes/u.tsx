import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Clock, Eye, TrendingUp, UserRound, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { SEO } from "@/components/SEO";
import { LOCALES, useSettings } from "@/lib/app-settings";
import { currencySymbol } from "@/lib/currencies";
import { decodePublicProfile, type PublicProfileData } from "@/lib/public-profile";
import { buildTutorProfileJsonLd, ROUTE_SEO } from "@/lib/seo";

export const Route = createFileRoute("/u")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Профиль репетитора — Digital Tutor" },
      {
        name: "description",
        content: "Публичная статистика репетитора: ученики, предмет, часы занятий и активность.",
      },
      { property: "og:title", content: "Профиль репетитора — Digital Tutor" },
      { property: "og:description", content: "Публичная статистика репетитора в Digital Tutor." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PublicProfilePage,
});

function Stat({
  icon: Icon,
  label,
  value,
  hidden,
  hiddenText,
}: {
  icon: typeof Users;
  label: string;
  value: string;
  hidden?: boolean;
  hiddenText?: string;
}) {
  return (
    <div className="rounded-2xl bg-surface p-6 ring-1 ring-border">
      <div className="mb-4 flex size-9 items-center justify-center rounded-lg bg-accent/10">
        <Icon className={`size-4 ${hidden ? "text-muted-foreground" : "text-accent"}`} />
      </div>
      <div
        className={`font-display text-2xl font-extrabold ${hidden ? "text-muted-foreground/60" : ""}`}
      >
        {hidden ? (hiddenText ?? "—") : value}
      </div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

const DAY_KEYS = ["wd_s1", "wd_s2", "wd_s3", "wd_s4", "wd_s5", "wd_s6", "wd_s0"];

function PublicProfilePage() {
  const { t, settings } = useSettings();
  const locale = LOCALES[settings.language];
  const [data, setData] = useState<PublicProfileData | null>(() =>
    typeof window === "undefined" ? null : decodePublicProfile(window.location.hash),
  );
  const [views, setViews] = useState(0);

  useEffect(() => {
    const onHash = () => setData(decodePublicProfile(window.location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (!data) return;
    try {
      const key = `tutorflow.pubviews.${data.uid ?? "anon"}`;
      const next = (Number(window.localStorage.getItem(key)) || 0) + 1;
      window.localStorage.setItem(key, String(next));
      setViews(next);
    } catch {
      /* ignore */
    }
  }, [data]);

  const cur = data ? currencySymbol(data.cur) : "";

  const experience = useMemo(() => {
    if (!data?.since) return "";
    const start = new Date(data.since);
    if (Number.isNaN(start.getTime())) return "";
    const months = Math.max(
      0,
      (new Date().getFullYear() - start.getFullYear()) * 12 +
        (new Date().getMonth() - start.getMonth()),
    );
    const y = Math.floor(months / 12);
    const m = months % 12;
    return (
      [y ? `${y} ${t("pub_years")}` : "", m ? `${m} ${t("pub_months")}` : ""]
        .filter(Boolean)
        .join(" ") || `0 ${t("pub_months")}`
    );
  }, [data, t]);

  const week = data?.week ?? null;
  const maxWeek = week ? Math.max(1, ...week) : 1;
  const hiddenText = t("pub_hidden");

  const fallbackSeo = ROUTE_SEO.u[settings.language];
  const profileName = data?.pub ? data.n || t("pub_title") : t("pub_title");
  const profileSubject = data?.pub && data.subj ? data.subj : undefined;
  const profileTitle = data?.pub
    ? profileSubject
      ? `${profileName} (${profileSubject}) — Digital Tutor`
      : `${profileName} — Digital Tutor`
    : fallbackSeo.title;
  const profileDescription = data?.pub && data.b ? data.b.slice(0, 155) : fallbackSeo.description;

  return (
    <div className="min-h-screen bg-background px-4 py-16 text-foreground sm:px-6">
      <SEO
        title={profileTitle}
        description={profileDescription}
        type="profile"
        path="/u"
        noIndex
        structuredData={
          data?.pub
            ? buildTutorProfileJsonLd({
                name: profileName,
                subject: profileSubject,
                description: profileDescription,
                image: data.a || undefined,
              })
            : null
        }
      />
      <main className="mx-auto max-w-2xl">
        {!data ? (
          <p className="text-center text-sm text-muted-foreground">{t("pub_empty")}</p>
        ) : !data.pub ? (
          <p className="text-center text-sm text-muted-foreground">{t("pub_private")}</p>
        ) : (
          <>
            <section className="animate-rise flex flex-col items-center text-center">
              <div className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-accent/10 ring-1 ring-border">
                {data.a ? (
                  <img
                    src={data.a}
                    alt={data.n || t("pub_title")}
                    className="size-full object-cover"
                  />
                ) : (
                  <UserRound className="size-10 text-accent" />
                )}
              </div>
              <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight">
                {data.n || t("pub_title")}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {[data.subj === null ? hiddenText : data.subj, data.c].filter(Boolean).join(" · ")}
              </p>
              {data.b ? (
                <p className="mt-4 max-w-lg text-pretty text-sm leading-relaxed text-muted-foreground">
                  {data.b}
                </p>
              ) : null}
              <p className="mt-4 text-sm font-semibold text-accent">
                {data.e || data.p ? [data.e, data.p].filter(Boolean).join(" · ") : hiddenText}
              </p>
            </section>

            <section className="animate-rise mt-10 grid gap-4 sm:grid-cols-3">
              <Stat
                icon={Users}
                label={t("pub_students")}
                value={String(data.s ?? 0)}
                hidden={data.s == null}
                hiddenText={hiddenText}
              />
              <Stat
                icon={Clock}
                label={t("pub_hours")}
                value={String(data.h ?? 0)}
                hidden={data.h == null}
                hiddenText={hiddenText}
              />
              <Stat
                icon={TrendingUp}
                label={t("pub_income")}
                value={`${(data.i ?? 0).toLocaleString(locale)} ${cur}`}
                hidden={data.i == null}
                hiddenText={hiddenText}
              />
              <Stat
                icon={BookOpen}
                label={t("pub_subject")}
                value={data.subj || "—"}
                hidden={data.subj === null}
                hiddenText={hiddenText}
              />
              <Stat
                icon={Clock}
                label={t("pub_experience")}
                value={experience || "—"}
                hidden={!data.since}
                hiddenText={hiddenText}
              />
              <Stat icon={Eye} label={t("pub_views_label")} value={String(views)} />
            </section>

            <section className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border">
              <h2 className="font-display text-lg font-bold">{t("pub_week")}</h2>
              {week ? (
                <div className="mt-5 flex h-32 items-end gap-2">
                  {week.map((v, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1.5">
                      <span className="text-[10px] font-semibold">{v || ""}</span>
                      <div
                        className={`w-full rounded-t-md ${v ? "bg-accent/70" : "bg-border/60"}`}
                        style={{ height: `${Math.max(4, Math.round((v / maxWeek) * 90))}px` }}
                      />
                      <span className="text-[10px] text-muted-foreground">{t(DAY_KEYS[i])}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">{t("pub_hidden_hint")}</p>
              )}
            </section>
          </>
        )}

        <div className="mt-12 text-center">
          <Link
            to="/"
            className="inline-flex rounded-full border border-border px-5 py-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
          >
            {t("pub_back")}
          </Link>
        </div>
      </main>
    </div>
  );
}
