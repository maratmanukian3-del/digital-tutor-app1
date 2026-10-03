import { createFileRoute } from "@tanstack/react-router";
import { BookOpenCheck, Check, Search, Lock, GraduationCap, Pencil, Trash2, Wallet } from "lucide-react";
import { useEffect, useState } from "react";

import { CURRENCY_SYMBOL, useSettings } from "@/lib/app-settings";
import { useSubscription } from "@/lib/subscription";
import { Link } from "@tanstack/react-router";
import {
  currentDueDate,
  isPaymentOverdue,
  isPaymentPaid,
  paymentAmount,
  studentDebt,
  studentWeekdays,
  useTutorData,
  type Student,
} from "@/lib/tutor-data";

export const Route = createFileRoute("/students")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Ученики и домашние задания — Digital Tutor" },
      {
        name: "description",
        content: "Карточки учеников, предмет и уровень, стоимость урока и статус домашних заданий.",
      },
      { property: "og:title", content: "Ученики и домашние задания — Digital Tutor" },
      { property: "og:description", content: "Все ученики репетитора и их прогресс." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: StudentsPage,
});

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-accent";

function EditCard({
  student,
  onClose,
}: {
  student: Student;
  onClose: () => void;
}) {
  const { t, settings } = useSettings();
  const { updateStudent, removeStudent } = useTutorData();
  const [draft, setDraft] = useState(student);
  const days = studentWeekdays(draft);
  const cur = CURRENCY_SYMBOL[settings.currency];


  return (
    <div className="rounded-xl border border-accent/40 p-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("f_name")}>
          <input
            className={inputClass}
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
          />
        </Field>
        <Field label={`${t("f_price")} (${cur})`}>
          <input
            type="number"
            min={0}
            step="0.5"
            placeholder="0"
            className={inputClass}
            value={draft.price === 0 ? "" : String(draft.price)}
            onChange={(e) => setDraft({ ...draft, price: Number(e.target.value) || 0 })}
          />
        </Field>
        <Field label={t("f_time")}>
          <input
            type="time"
            className={inputClass}
            value={draft.time}
            onChange={(e) => setDraft({ ...draft, time: e.target.value })}
          />
        </Field>
        <Field label={t("f_level")}>
          <input
            className={inputClass}
            value={draft.level}
            onChange={(e) => setDraft({ ...draft, level: e.target.value })}
          />
        </Field>
        <Field label={t("f_age")}>
          <input
            type="number"
            min={0}
            placeholder="0"
            className={inputClass}
            value={draft.age === 0 ? "" : String(draft.age)}
            onChange={(e) => setDraft({ ...draft, age: Number(e.target.value) || 0 })}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label={t("f_materials")}>
            <textarea
              rows={3}
              placeholder={t("materials_hint")}
              className={inputClass}
              value={draft.materials ?? ""}
              onChange={(e) => setDraft({ ...draft, materials: e.target.value })}
            />
          </Field>
          <p className="mt-1 text-[11px] text-muted-foreground">{t("materials_hint")}</p>
        </div>

        <div className="sm:col-span-2">
          <Field label={t("f_weekdays")}>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const on = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setDraft({
                        ...draft,
                        weekday: undefined,
                        weekdays: on ? days.filter((x) => x !== d) : [...days, d].sort(),
                      })
                    }
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      on
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border text-muted-foreground hover:border-accent/40"
                    }`}
                  >
                    {t(`wd_s${d}`)}
                  </button>
                );
              })}
            </div>
          </Field>
          <p className="mt-1 text-[11px] text-muted-foreground">{t("weekdays_hint")}</p>
        </div>
        <div className="sm:col-span-2">

          <Field label={t("f_note")}>
            <input
              className={inputClass}
              value={draft.note}
              onChange={(e) => setDraft({ ...draft, note: e.target.value })}
            />
          </Field>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          onClick={() => {
            updateStudent(student.id, draft);
            onClose();
          }}
          className="rounded-full bg-accent px-4 py-1.5 text-xs font-semibold text-accent-foreground"
        >
          {t("save")}
        </button>
        <button
          onClick={onClose}
          className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          {t("cancel")}
        </button>
        <button
          onClick={() => {
            removeStudent(student.id);
            onClose();
          }}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-destructive/40 px-4 py-1.5 text-xs font-semibold text-destructive"
        >
          <Trash2 className="size-3.5" />
          {t("delete")}
        </button>
      </div>
    </div>
  );
}

function StudentsPage() {
  const { t, settings, update } = useSettings();
  const { students: allStudents, addStudent, updateStudent } = useTutorData();
  const { studentLimit } = useSubscription();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const students = q ? allStudents.filter((s) => s.name.toLowerCase().startsWith(q)) : allStudents;
  const canAdd = allStudents.length < studentLimit;
  const lockedIds = new Set(allStudents.slice(studentLimit).map((s) => s.id));
  const activeStudents = students.filter((s) => !lockedIds.has(s.id));
  const [editing, setEditing] = useState<string | null>(null);
  const cur = CURRENCY_SYMBOL[settings.currency];

  // Автоотметка оплаты после наступления срока
  useEffect(() => {
    if (!settings.autoPaid) return;
    const run = () => {
      students.forEach((s) => {
        if (isPaymentOverdue(s)) {
          const due = currentDueDate(s);
          if (due) updateStudent(s.id, { paidUntil: due });
        }
      });
    };
    run();
    const id = window.setInterval(run, 60_000);
    return () => window.clearInterval(id);
  }, [settings.autoPaid, students, updateStudent]);



  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t("students_title")}
        </h1>
        <p className="animate-rise mt-2 text-sm text-muted-foreground">{t("students_sub")}</p>
        <div className="animate-rise relative mt-6 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск ученика по имени…"
            className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-4 text-sm outline-none focus:border-accent"
          />
        </div>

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
            {students.map((s) =>
              editing === s.id ? (
                <div key={s.id} className="sm:col-span-2 lg:col-span-3">
                  <EditCard student={s} onClose={() => setEditing(null)} />
                </div>
              ) : lockedIds.has(s.id) ? (
                <div
                  key={s.id}
                  className="relative overflow-hidden rounded-xl border border-border/60 p-5"
                >
                  <div className="pointer-events-none select-none opacity-40 blur-[2px]">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                      <span className="truncate font-display text-base font-bold">{s.name}</span>
                      <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
                        {s.level}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {s.age} {t("years")} · {s.price.toLocaleString("uk-UA")} {cur} {t("per_lesson")} · {s.time}
                    </p>
                  </div>
                  <Link
                    to="/premium"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-background/60 text-center"
                  >
                    <Lock className="size-5 text-accent" />
                    <span className="text-xs font-semibold">Доступно на следующем тарифе</span>
                    <span className="text-[11px] text-muted-foreground">Лимит: {studentLimit} учеников</span>
                  </Link>
                </div>
              ) : (
                <div
                  key={s.id}
                  className="rounded-xl border border-border/60 p-5 transition-colors hover:border-accent/40"
                >
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                    <span className="truncate font-display text-base font-bold">{s.name}</span>
                    <span className="shrink-0 rounded-full bg-accent/10 px-2 py-0.5 text-xs font-semibold text-accent">
                      {s.level}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {s.age} {t("years")} · {s.price.toLocaleString("uk-UA")} {cur} {t("per_lesson")} ·{" "}
                    {s.time}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {studentWeekdays(s).length
                      ? studentWeekdays(s)
                          .map((d) => t(`wd_s${d}`))
                          .join(", ")
                      : t("weekday_none")}

                    {" · "}
                    <span className={studentDebt(s) > 0 ? "font-semibold text-destructive" : ""}>
                      {t("f_debt")}: {studentDebt(s).toLocaleString("uk-UA")} {cur}
                    </span>
                  </p>
                  <p className="mt-3 text-sm">{s.note}</p>

                  <button
                    onClick={() => setEditing(s.id)}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
                  >
                    <Pencil className="size-3.5" />
                    {t("edit")}
                  </button>
                </div>
              ),
            )}
            {canAdd ? (
              <button
                onClick={addStudent}
                className="flex min-h-32 items-center justify-center rounded-xl border border-dashed border-border text-sm font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
              >
                {t("add_student")}
              </button>
            ) : (
              <Link
                to="/premium"
                className="flex min-h-32 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
              >
                <Lock className="size-4" />
                <span className="font-semibold">Лимит тарифа: {studentLimit} учеников</span>
                <span className="text-xs">Повысьте тариф, чтобы добавить больше</span>
              </Link>
            )}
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
            {activeStudents.map((h) => (
              <li
                key={h.id}
                className={`${settings.compact ? "py-2.5" : "py-4"} first:pt-0 last:pb-0`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm font-semibold">{h.name}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      {h.homeworkDate ? `${t("hw_date")}: ${h.homeworkDate}` : t("hw_none")}
                    </span>
                    <button
                      onClick={() => updateStudent(h.id, { submitted: !h.submitted })}
                      className={
                        h.submitted
                          ? "shrink-0 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent"
                          : "shrink-0 rounded-full border border-border px-3 py-1 text-xs font-semibold text-muted-foreground"
                      }
                    >
                      {h.submitted ? t("submitted") : t("pending")}
                    </button>
                  </span>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <input
                    className={inputClass}
                    placeholder={t("hw_placeholder")}
                    value={h.homework}
                    onChange={(e) =>
                      updateStudent(h.id, {
                        homework: e.target.value,
                        homeworkDate: e.target.value
                          ? h.homeworkDate || new Date().toISOString().slice(0, 10)
                          : undefined,
                      })
                    }
                  />
                  <input
                    type="date"
                    className={`${inputClass} sm:w-44`}
                    value={h.homeworkDate ?? ""}
                    onChange={(e) => updateStudent(h.id, { homeworkDate: e.target.value })}
                  />
                </div>
              </li>
            ))}
          </ul>

        </section>

        <section
          className="animate-rise mt-6 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8"
          style={{ animationDelay: "0.35s" }}
        >
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
              <Wallet className="size-4 text-accent" />
            </div>
            <h2 className="font-display text-lg font-bold">{t("pay_title")}</h2>
            <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
              {t("auto_paid")}
              <button
                role="switch"
                aria-checked={settings.autoPaid}
                onClick={() => update({ autoPaid: !settings.autoPaid })}
                className={`relative h-5 w-10 shrink-0 rounded-full transition-colors ${
                  settings.autoPaid ? "bg-accent" : "bg-border"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-background transition-transform ${
                    settings.autoPaid ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </label>
          </div>
          <ul className="divide-y divide-border/60">
            {activeStudents.map((s) => {
              const due = currentDueDate(s);
              const paid = isPaymentPaid(s);
              const overdue = isPaymentOverdue(s);
              return (
                <li
                  key={s.id}
                  className={`${settings.compact ? "py-2.5" : "py-4"} first:pt-0 last:pb-0`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-semibold">{s.name}</span>
                    <span className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          overdue ? "text-destructive" : paid ? "text-accent" : "text-muted-foreground"
                        }`}
                      >
                        {!due
                          ? t("pay_none")
                          : paid
                            ? t("pay_paid")
                            : `${overdue ? t("pay_overdue") : t("pay_wait")} · ${paymentAmount(
                                s,
                              ).toLocaleString("uk-UA")} ${cur}`}
                      </span>
                      <button
                        disabled={!due}
                        onClick={() =>
                          updateStudent(s.id, { paidUntil: paid ? undefined : (due ?? undefined) })
                        }
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-40 ${
                          paid
                            ? "bg-accent/10 text-accent"
                            : "border border-border text-muted-foreground hover:border-accent/40 hover:text-accent"
                        }`}
                      >
                        <Check className="size-3.5" />
                        {paid ? t("pay_paid") : t("pay_mark")}
                      </button>
                    </span>
                  </div>
                  <div className="mt-2 grid gap-2 sm:grid-cols-[auto_minmax(0,1fr)]">
                    <input
                      type="date"
                      className={`${inputClass} sm:w-44`}
                      value={s.payDue ?? ""}
                      onChange={(e) => updateStudent(s.id, { payDue: e.target.value || undefined })}
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      placeholder={`${t("pay_amount")} (${cur})`}
                      className={inputClass}
                      value={!s.payAmount ? "" : String(s.payAmount)}
                      onChange={(e) =>
                        updateStudent(s.id, { payAmount: Number(e.target.value) || undefined })
                      }
                    />
                  </div>
                  {due ? (
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      {t("pay_next")}: {due}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>

      </main>
    </div>
  );
}
