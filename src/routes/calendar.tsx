import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { AppNav } from "@/components/AppNav";
import { useSettings } from "@/lib/app-settings";

export const Route = createFileRoute("/calendar")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Календарь заметок репетитора — TutorFlow" },
      {
        name: "description",
        content:
          "Календарь на год: заметки к любому дню, планы уроков и напоминания репетитора английского.",
      },
      { property: "og:title", content: "Календарь заметок — TutorFlow" },
      { property: "og:description", content: "Заметки на каждый день учебного года." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CalendarPage,
});

const STORAGE_KEY = "tutorflow.calendar";

const MONTHS: Record<string, string[]> = {
  ru: ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"],
  uk: ["Січень","Лютий","Березень","Квітень","Травень","Червень","Липень","Серпень","Вересень","Жовтень","Листопад","Грудень"],
  en: ["January","February","March","April","May","June","July","August","September","October","November","December"],
};

const WEEKDAYS: Record<string, string[]> = {
  ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  uk: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

const key = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function CalendarPage() {
  const { t, settings } = useSettings();
  const lang = settings.language;
  const today = new Date();

  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [selected, setSelected] = useState(key(today.getFullYear(), today.getMonth(), today.getDate()));
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState("");

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setNotes(JSON.parse(raw) as Record<string, string>);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    setDraft(notes[selected] ?? "");
  }, [selected, notes]);

  const save = (text: string) => {
    setNotes((prev) => {
      const next = { ...prev };
      if (text.trim()) next[selected] = text.trim();
      else delete next[selected];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const weekStartsMon = settings.weekStart === "mon";
  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const shift = weekStartsMon ? (first.getDay() + 6) % 7 : first.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return [
      ...Array.from({ length: shift }, () => null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
  }, [year, month, weekStartsMon]);

  const weekdays = weekStartsMon
    ? WEEKDAYS[lang]
    : [WEEKDAYS[lang][6], ...WEEKDAYS[lang].slice(0, 6)];

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const yearNotes = Object.keys(notes).filter((k) => k.startsWith(`${year}-`)).length;

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <AppNav />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t("calendar_title")}
        </h1>
        <p className="animate-rise mt-2 text-sm text-muted-foreground">
          {t("calendar_sub")} · {year}: {yearNotes}
        </p>

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section className="animate-rise rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <button
                onClick={() => shiftMonth(-1)}
                aria-label="prev"
                className="rounded-full border border-border p-2 transition-colors hover:bg-accent/10"
              >
                <ChevronLeft className="size-4" />
              </button>
              <div className="text-center">
                <div className="font-display text-lg font-bold">{MONTHS[lang][month]}</div>
                <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                  <button onClick={() => setYear(year - 1)} className="hover:text-foreground">
                    ‹
                  </button>
                  {year}
                  <button onClick={() => setYear(year + 1)} className="hover:text-foreground">
                    ›
                  </button>
                </div>
              </div>
              <button
                onClick={() => shiftMonth(1)}
                aria-label="next"
                className="rounded-full border border-border p-2 transition-colors hover:bg-accent/10"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {weekdays.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((day, i) => {
                if (!day) return <div key={`e${i}`} />;
                const k = key(year, month, day);
                const isToday = k === key(today.getFullYear(), today.getMonth(), today.getDate());
                const isSelected = k === selected;
                return (
                  <button
                    key={k}
                    onClick={() => setSelected(k)}
                    className={`relative aspect-square rounded-lg text-sm font-semibold transition-colors ${
                      isSelected
                        ? "bg-accent text-accent-foreground"
                        : isToday
                          ? "bg-accent/15 text-accent"
                          : "hover:bg-accent/10"
                    }`}
                  >
                    {day}
                    {notes[k] ? (
                      <span
                        className={`absolute inset-x-0 bottom-1.5 mx-auto size-1.5 rounded-full ${
                          isSelected ? "bg-accent-foreground" : "bg-accent"
                        }`}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </section>

          <section
            className="animate-rise rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6"
            style={{ animationDelay: "0.1s" }}
          >
            <div className="mb-4 flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
                <CalendarDays className="size-4 text-accent" />
              </div>
              <h2 className="font-display text-lg font-bold">{selected}</h2>
            </div>

            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={7}
              placeholder={t("calendar_placeholder")}
              className="w-full resize-none rounded-xl border border-border bg-background/60 p-3 text-sm outline-none focus:border-accent"
            />
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => save(draft)}
                className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
              >
                {t("save")}
              </button>
              {notes[selected] ? (
                <button
                  onClick={() => {
                    setDraft("");
                    save("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Trash2 className="size-3.5" /> {t("delete")}
                </button>
              ) : null}
            </div>

            <h3 className="mt-7 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("calendar_recent")}
            </h3>
            <ul className="mt-3 grid gap-2">
              {Object.entries(notes)
                .sort(([a], [b]) => a.localeCompare(b))
                .slice(0, 6)
                .map(([k, v]) => (
                  <li key={k}>
                    <button
                      onClick={() => setSelected(k)}
                      className="w-full rounded-lg border border-border/60 px-3 py-2 text-left text-sm transition-colors hover:border-accent/60"
                    >
                      <span className="mr-2 font-semibold text-accent">{k}</span>
                      <span className="text-muted-foreground">{v.slice(0, 40)}</span>
                    </button>
                  </li>
                ))}
              {Object.keys(notes).length === 0 ? (
                <li className="text-sm text-muted-foreground">{t("calendar_empty")}</li>
              ) : null}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
