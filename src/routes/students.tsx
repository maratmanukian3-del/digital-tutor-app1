import { createFileRoute } from "@tanstack/react-router";
import {
  BookOpenCheck,
  Search,
  Lock,
  GraduationCap,
  Pencil,
  Trash2,
  Download,
  FileText,
  Send,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useSubscription } from "@/lib/subscription";
import { Link } from "@tanstack/react-router";
import {
  saveStudentFile,
  deleteStudentFile,
  downloadStudentFile,
  formatFileSize,
  type StudentFile,
} from "@/lib/file-storage";
import {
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-2 text-sm outline-none transition-colors focus:border-accent";

function EditCard({ student, onClose }: { student: Student; onClose: () => void }) {
  const { t, settings } = useSettings();
  const { updateStudent, removeStudent } = useTutorData();
  const [draft, setDraft] = useState(student);
  const days = studentWeekdays(draft);
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const newFiles: StudentFile[] = [];
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      try {
        const saved = await saveStudentFile(f);
        newFiles.push(saved);
      } catch (err) {
        console.error("Failed to save file", err);
      }
    }
    if (newFiles.length > 0) {
      setDraft((prev) => ({
        ...prev,
        files: [...(prev.files || []), ...newFiles],
      }));
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleRemoveFile = async (fileId: string) => {
    await deleteStudentFile(fileId);
    setDraft((prev) => ({
      ...prev,
      files: (prev.files || []).filter((f) => f.id !== fileId),
    }));
  };

  return (
    <div className="space-y-4">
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
          {draft.price > 0 ? (
            <span className="mt-1 block text-[11px] text-accent font-medium">
              ≈ {((studentWeekdays(draft).length || 1) * 4 * draft.price).toLocaleString(locale)}{" "}
              {cur}
              {t("st_per_mo_short")} ({studentWeekdays(draft).length || 1}{" "}
              {t("st_lessons_wk_short")} × 4)
            </span>
          ) : null}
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
        <Field label={t("f_telegram")}>
          <input
            type="text"
            placeholder={t("f_telegram_ph")}
            className={inputClass}
            value={draft.telegram ?? ""}
            onChange={(e) => setDraft({ ...draft, telegram: e.target.value })}
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label={t("f_materials")}>
            <textarea
              rows={2}
              placeholder={t("materials_hint")}
              className={inputClass}
              value={draft.materials ?? ""}
              onChange={(e) => setDraft({ ...draft, materials: e.target.value })}
            />
          </Field>
          <p className="mt-1 text-[11px] text-muted-foreground">{t("materials_hint")}</p>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("st_ebooks")}
          </label>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition-all ${
              isDragging
                ? "border-accent bg-accent/15 ring-2 ring-accent/30"
                : "border-border/80 bg-background/40 hover:border-accent/50 hover:bg-background/70"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <div className="flex flex-col items-center justify-center gap-2">
              <div className="flex size-10 items-center justify-center rounded-full bg-accent/15 text-accent">
                <UploadCloud className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">{t("st_drop_title")}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{t("st_drop_sub")}</p>
              </div>
            </div>
          </div>

          {(draft.files || []).length > 0 ? (
            <ul className="mt-3 divide-y divide-border/60 rounded-xl border border-border/70 bg-background/40">
              {(draft.files || []).map((file) => (
                <li key={file.id} className="flex items-center justify-between gap-3 p-3 text-xs">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText className="size-4 shrink-0 text-accent" />
                    <div className="truncate">
                      <p className="truncate font-semibold text-foreground">{file.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadStudentFile(file);
                      }}
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-accent/10 hover:text-accent"
                      title={t("st_dl_file")}
                    >
                      <Download className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRemoveFile(file.id);
                      }}
                      className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      title={t("st_del_file")}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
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

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={() => {
            updateStudent(student.id, draft);
            onClose();
          }}
          className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
        >
          {t("save")}
        </button>
        <button
          onClick={onClose}
          className="rounded-full border border-border px-6 py-2.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          {t("cancel")}
        </button>
        <button
          onClick={() => {
            removeStudent(student.id);
            onClose();
          }}
          className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-destructive/40 px-5 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10"
        >
          <Trash2 className="size-4" />
          {t("delete")}
        </button>
      </div>
    </div>
  );
}

function StudentsPage() {
  const { t, settings } = useSettings();
  const { students: allStudents, addStudent, updateStudent, seedDemoStudents } = useTutorData();
  const { studentLimit } = useSubscription();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const students = q ? allStudents.filter((s) => s.name.toLowerCase().startsWith(q)) : allStudents;
  const canAdd = allStudents.length < studentLimit;
  const lockedIds = new Set(allStudents.slice(studentLimit).map((s) => s.id));
  const activeStudents = students.filter((s) => !lockedIds.has(s.id));
  const [editing, setEditing] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"students" | "homework">("students");
  const editingStudent = allStudents.find((s) => s.id === editing);
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <main className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
          {t("students_title")}
        </h1>
        <p className="animate-rise mt-1.5 text-sm text-muted-foreground sm:mt-2">
          {t("students_sub")}
        </p>
        <div className="animate-rise relative mt-4 max-w-md sm:mt-6">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("st_search_ph")}
            className="w-full rounded-full border border-border bg-surface py-2.5 pl-10 pr-4 text-sm outline-none focus:border-accent"
          />
        </div>

        {/* Mobile segmented tabs between Students & Homework */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1 ring-1 ring-border sm:hidden">
          <button
            type="button"
            onClick={() => setMobileTab("students")}
            className={`min-h-10 rounded-xl px-3 text-xs font-bold transition-colors ${
              mobileTab === "students"
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("mob_tab_students")} ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("homework")}
            className={`min-h-10 rounded-xl px-3 text-xs font-bold transition-colors ${
              mobileTab === "homework"
                ? "bg-accent text-accent-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {t("mob_tab_hw")} ({activeStudents.length})
          </button>
        </div>

        <section
          className={`${mobileTab === "students" ? "block" : "hidden sm:block"} animate-rise mt-4 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-8 sm:p-8`}
          style={{ animationDelay: "0.15s" }}
        >
          <div className="mb-4 flex items-center gap-3 sm:mb-6">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/10">
              <GraduationCap className="size-4 text-accent" />
            </div>
            <h2 className="font-display text-lg font-bold">{t("students_title")}</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {students.map((s) =>
              lockedIds.has(s.id) ? (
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
                      {s.age} {t("years")} · {s.price.toLocaleString(locale)} {cur}{" "}
                      {t("per_lesson")} · {s.time}
                    </p>
                  </div>
                  <Link
                    to="/premium"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-background/60 text-center"
                  >
                    <Lock className="size-5 text-accent" />
                    <span className="text-xs font-semibold">{t("st_next_plan")}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {studentLimit === Infinity
                        ? t("st_unlimited")
                        : t("st_limit_count").replace("{n}", String(studentLimit))}
                    </span>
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
                    {s.age} {t("years")} · {s.price.toLocaleString(locale)} {cur} {t("per_lesson")}{" "}
                    (~{paymentAmount(s).toLocaleString(locale)} {cur}
                    {t("st_per_mo_short")}) · {s.time}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {studentWeekdays(s).length
                      ? studentWeekdays(s)
                          .map((d) => t(`wd_s${d}`))
                          .join(", ")
                      : t("weekday_none")}

                    {" · "}
                    <span className={studentDebt(s) > 0 ? "font-semibold text-destructive" : ""}>
                      {t("f_debt")}: {studentDebt(s).toLocaleString(locale)} {cur}
                    </span>
                  </p>
                  {s.telegram ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-accent">
                      <Send className="size-3 shrink-0" />
                      <span className="truncate">{s.telegram}</span>
                    </p>
                  ) : null}
                  <p className="mt-3 text-sm">{s.note}</p>

                  {s.files && s.files.length > 0 ? (
                    <div className="mt-3 border-t border-border/60 pt-2.5">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("st_books_count").replace("{n}", String(s.files.length))}
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {s.files.map((file) => (
                          <button
                            key={file.id}
                            type="button"
                            onClick={() => downloadStudentFile(file)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
                            title={`${t("st_dl_named").replace("{name}", file.name)} (${formatFileSize(file.size)})`}
                          >
                            <FileText className="size-3 text-accent" />
                            <span className="max-w-[130px] truncate">{file.name}</span>
                            <Download className="size-3 text-muted-foreground" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <button
                    onClick={() => setEditing(s.id)}
                    className="mt-4 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent sm:min-h-0 sm:px-3"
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
            ) : null}
            {allStudents.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  seedDemoStudents();
                  toast.success(t("st_demo_loaded"));
                }}
                className="flex min-h-32 items-center justify-center gap-2 rounded-xl border border-dashed border-accent/50 bg-accent/5 px-4 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
              >
                <Sparkles className="size-4" />
                {t("st_load_demo")}
              </button>
            ) : null}
            {!canAdd ? (
              <Link
                to="/premium"
                className="flex min-h-32 flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
              >
                <Lock className="size-4" />
                <span className="font-semibold">
                  {studentLimit === Infinity
                    ? t("st_unlimited_plan")
                    : t("st_plan_limit_count").replace("{n}", String(studentLimit))}
                </span>
                <span className="text-xs">{t("st_upgrade_hint")}</span>
              </Link>
            ) : null}
          </div>
        </section>

        <section
          className={`${mobileTab === "homework" ? "block" : "hidden sm:block"} animate-rise mt-4 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8`}
          style={{ animationDelay: "0.25s" }}
        >
          <div className="mb-4 flex items-center gap-3 sm:mb-6">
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
      </main>
      <Dialog open={!!editingStudent} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="max-h-[92vh] w-[calc(100vw-2rem)] max-w-2xl gap-4 overflow-y-auto rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6"
        >
          <DialogTitle className="sr-only">{editingStudent?.name ?? ""}</DialogTitle>
          {editingStudent ? (
            <EditCard student={editingStudent} onClose={() => setEditing(null)} />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
