import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, TrendingUp, UserRound, Users } from "lucide-react";
import { useEffect, useState } from "react";

import { CURRENCY_SYMBOL, useSettings } from "@/lib/app-settings";
import { decodePublicProfile, type PublicProfileData } from "@/lib/public-profile";

export const Route = createFileRoute("/u")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Профиль репетитора — TutorFlow" },
      {
        name: "description",
        content: "Публичная статистика репетитора: количество учеников, часы занятий и доход.",
      },
      { property: "og:title", content: "Профиль репетитора — TutorFlow" },
      { property: "og:description", content: "Публичная статистика репетитора в TutorFlow." },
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
}: {
  icon: typeof Users;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-surface p-6 ring-1 ring-border">
      <div className="mb-4 flex size-9 items-center justify-center rounded-lg bg-accent/10">
        <Icon className="size-4 text-accent" />
      </div>
      <div className="font-display text-2xl font-extrabold">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function PublicProfilePage() {
  const { t } = useSettings();
  const [data, setData] = useState<PublicProfileData | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setData(decodePublicProfile(window.location.hash));
    setReady(true);
  }, []);

  const cur = data ? (CURRENCY_SYMBOL[data.cur as "UAH"] ?? "") : "";

  return (
    <div className="min-h-screen bg-background px-4 py-16 text-foreground sm:px-6">
      <main className="mx-auto max-w-2xl">
        {!ready ? null : !data ? (
          <p className="text-center text-sm text-muted-foreground">{t("pub_empty")}</p>
        ) : !data.pub ? (
          <p className="text-center text-sm text-muted-foreground">{t("pub_private")}</p>
        ) : (
          <>
            <section className="animate-rise flex flex-col items-center text-center">
              <div className="flex size-24 items-center justify-center overflow-hidden rounded-full bg-accent/10 ring-1 ring-border">
                {data.a ? (
                  <img src={data.a} alt={data.n || t("pub_title")} className="size-full object-cover" />
                ) : (
                  <UserRound className="size-10 text-accent" />
                )}
              </div>
              <h1 className="mt-5 font-display text-3xl font-extrabold tracking-tight">
                {data.n || t("pub_title")}
              </h1>
              {data.c ? <p className="mt-1 text-sm text-muted-foreground">{data.c}</p> : null}
              {data.b ? (
                <p className="mt-4 max-w-lg text-pretty text-sm leading-relaxed text-muted-foreground">
                  {data.b}
                </p>
              ) : null}
              {data.e || data.p ? (
                <p className="mt-4 text-sm font-semibold text-accent">
                  {[data.e, data.p].filter(Boolean).join(" · ")}
                </p>
              ) : null}
            </section>

            <section className="animate-rise mt-10 grid gap-4 sm:grid-cols-3">
              {data.s != null ? (
                <Stat icon={Users} label={t("pub_students")} value={String(data.s)} />
              ) : null}
              {data.h != null ? (
                <Stat icon={Clock} label={t("pub_hours")} value={String(data.h)} />
              ) : null}
              {data.i != null ? (
                <Stat
                  icon={TrendingUp}
                  label={t("pub_income")}
                  value={`${data.i.toLocaleString("uk-UA")} ${cur}`}
                />
              ) : null}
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
