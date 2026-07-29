import { createFileRoute } from "@tanstack/react-router";
import { BookOpenCheck, GraduationCap } from "lucide-react";

import { AppNav } from "@/components/AppNav";
import { CURRENCY_SYMBOL, useSettings } from "@/lib/app-settings";
import { homework, students } from "@/lib/demo-data";

export const Route = createFileRoute("/students")({
  head: () => ({
    meta: [
      { title: "Ученики и домашние задания — TutorFlow" },
      {
        name: "description",
        content: "Карточки учеников, уровень, стоимость урока и статус домашних заданий.",
      },
      { property: "og:title", content: "Ученики и домашние задания — TutorFlow" },
      { property: "og:description", content: "Все ученики репетитора и их прогресс." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StudentsPage,
});

function StudentsPage() {
  const { t, settings } = useSettings();
  const cur = CURRENCY_SYMBOL[settings.currency];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <AppNav />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t("students_title")}
        </h1>
        <p className="animate-rise mt-2 text-sm text-muted-foreground">{t("students_sub")}</p>

        <section
          className="animate-rise mt-8 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.15s" }}
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
              <GraduationCap className="size-4 text-accent" />
            </div>
            <h2 className="font-display text-lg font-bold">{t("students_title")}</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {students.map((s) => (
              <div
                key={s.name}
                className="rounded-xl border border-border/60 p-5 transition-colors hover:border-accent/40"
              >
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                  <span className="truncate font-display text-base font-bold">{s.name}</span>
                  <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
                    {s.level}
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {s.age} {t("years")} · {s.price} {cur} {t("per_lesson")}
                </p>
                <p className="mt-3 text-sm">{s.note}</p>
              </div>
            ))}
            <button className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-border text-sm font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent">
              {t("add_student")}
            </button>
          </div>
        </section>

        <section
          className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.25s" }}
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
              <BookOpenCheck className="size-4 text-accent" />
            </div>
            <h2 className="font-display text-lg font-bold">{t("homework_title")}</h2>
          </div>
          <ul className="divide-y divide-border/60">
            {homework.map((h) => (
              <li
                key={h.student}
                className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 ${
                  settings.compact ? "py-2.5" : "py-4"
                } first:pt-0 last:pb-0`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{h.student}</span>
                  <span className="block truncate text-xs text-muted-foreground">{h.task}</span>
                </span>
                <span
                  className={
                    h.submitted
                      ? "shrink-0 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent"
                      : "shrink-0 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground"
                  }
                >
                  {h.submitted ? t("submitted") : t("pending")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
