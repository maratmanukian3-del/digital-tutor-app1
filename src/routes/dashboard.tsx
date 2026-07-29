import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  GraduationCap,
  BookOpenCheck,
  TrendingUp,
} from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Кабинет репетитора — TutorFlow" },
      {
        name: "description",
        content:
          "Расписание на сегодня, карточки учеников, домашние задания и статистика дохода репетитора.",
      },
      { property: "og:title", content: "Кабинет репетитора — TutorFlow" },
      {
        property: "og:description",
        content: "Уроки дня, ученики, домашние задания и доход в одном экране.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const stats = [
  { label: "Сегодня", value: "1 200 ₴", hint: "3 урока" },
  { label: "За неделю", value: "6 800 ₴", hint: "17 уроков" },
  { label: "За месяц", value: "24 400 ₴", hint: "61 урок" },
];

const lessons = [
  { time: "10:00", name: "Аня К.", level: "B1", price: "400 ₴", done: true },
  { time: "14:30", name: "Максим Д.", level: "A2", price: "400 ₴", done: true },
  { time: "18:00", name: "Ирина С.", level: "C1", price: "500 ₴", done: false },
];

const students = [
  { name: "Аня К.", age: 14, level: "B1", price: "400 ₴", note: "Готовим ВНО" },
  { name: "Максим Д.", age: 9, level: "A2", price: "400 ₴", note: "Игровые задания" },
  { name: "Ирина С.", age: 31, level: "C1", price: "500 ₴", note: "Business English" },
];

const homework = [
  { student: "Аня К.", task: "Unit 5, ex. 3–6", status: "Сдано" },
  { student: "Максим Д.", task: "Карточки: family", status: "Ожидает" },
  { student: "Ирина С.", task: "Эссе 180 слов", status: "Ожидает" },
];

function Dashboard() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-6 sm:flex sm:justify-between">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2 font-display text-lg font-bold tracking-tight"
          >
            <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">TutorFlow</span>
          </Link>
          <span className="shrink-0 rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
            Бесплатный план · 3 ученика
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          Среда, сегодня
        </h1>
        <p className="animate-rise mt-2 text-sm text-muted-foreground">
          3 урока запланировано · 2 проведено
        </p>

        <section className="mt-10 grid gap-4 sm:grid-cols-3">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className="animate-rise rounded-2xl bg-surface p-6 ring-1 ring-border"
              style={{ animationDelay: `${0.1 * (i + 1)}s` }}
            >
              <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <TrendingUp className="size-3.5 text-accent" />
                {s.label}
              </div>
              <div className="mt-3 font-display text-3xl font-bold">{s.value}</div>
              <div className="mt-1 text-xs text-muted-foreground">{s.hint}</div>
            </div>
          ))}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <section
            className="animate-rise rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
            style={{ animationDelay: "0.4s" }}
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                <CalendarClock className="size-4 text-accent" />
              </div>
              <h2 className="font-display text-lg font-bold">Сегодняшние уроки</h2>
            </div>
            <ul className="divide-y divide-border/60">
              {lessons.map((l) => (
                <li
                  key={l.time}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <span className="shrink-0 font-display text-sm font-bold text-accent">
                    {l.time}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{l.name}</span>
                    <span className="text-xs text-muted-foreground">
                      Уровень {l.level} · {l.price}
                    </span>
                  </span>
                  {l.done ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                      <Check className="size-3" /> Проведён
                    </span>
                  ) : (
                    <button className="shrink-0 rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-semibold transition-colors hover:bg-accent hover:text-accent-foreground">
                      Отметить
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section
            className="animate-rise rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
            style={{ animationDelay: "0.5s" }}
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                <BookOpenCheck className="size-4 text-accent" />
              </div>
              <h2 className="font-display text-lg font-bold">Домашние задания</h2>
            </div>
            <ul className="divide-y divide-border/60">
              {homework.map((h) => (
                <li
                  key={h.student}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4 first:pt-0 last:pb-0"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{h.student}</span>
                    <span className="block truncate text-xs text-muted-foreground">{h.task}</span>
                  </span>
                  <span
                    className={
                      h.status === "Сдано"
                        ? "shrink-0 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent"
                        : "shrink-0 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground"
                    }
                  >
                    {h.status}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section
          className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.6s" }}
        >
          <div className="mb-6 flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
              <GraduationCap className="size-4 text-accent" />
            </div>
            <h2 className="font-display text-lg font-bold">Ученики</h2>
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
                  {s.age} лет · {s.price} за урок
                </p>
                <p className="mt-3 text-sm">{s.note}</p>
              </div>
            ))}
            <button className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-border text-sm font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent">
              + Добавить ученика
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
