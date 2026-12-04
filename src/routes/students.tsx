import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  BookOpenCheck,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Link2,
  Lock,
  Pencil,
  RefreshCw,
  Search,
  Send,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { SEO } from "@/components/SEO";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useAccount } from "@/lib/account";
import { CURRENCY_SYMBOL, LOCALES, useSettings } from "@/lib/app-settings";
import {
  deleteStudentFile,
  downloadStudentFile,
  formatFileSize,
  saveStudentFile,
  type StudentFile,
} from "@/lib/file-storage";
import {
  DEFAULT_LESSON_DURATION_MIN,
  findRecurringConflictsForStudent,
  formatTimeInterval,
  LESSON_DURATION_PRESETS,
  normalizeDurationMin,
  studentHasCustomDayTimes,
  studentTimeForWeekday,
  type RecurringScheduleConflict,
} from "@/lib/lesson-time";
import { useProfile } from "@/lib/profile";
import { ROUTE_SEO } from "@/lib/seo";
import {
  buildStudentPortalShareMessage,
  buildStudentPortalSnapshot,
  buildStudentPortalUrl,
  ensureStudentPortalToken,
  generateStudentPortalToken,
} from "@/lib/student-portal";
import { publishStudentPortalSnapshot } from "@/lib/student-portal-client";
import { useSubscription } from "@/lib/subscription";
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

function Field({
  label,
  hint,
  asGroup = false,
  children,
}: {
  label: string;
  hint?: string;
  asGroup?: boolean;
  children: React.ReactNode;
}) {
  const Tag = asGroup ? "div" : "label";
  return (
    <Tag className="block" {...(asGroup ? { role: "group", "aria-label": label } : {})}>
      <span className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <span>{label}</span>
        {hint ? (
          <span className="text-[11px] font-medium normal-case tracking-normal text-accent tabular-nums">
            {hint}
          </span>
        ) : null}
      </span>
      {children}
    </Tag>
  );
}

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-2 text-sm outline-none transition-colors focus:border-accent";

function sanitizeDayTimes(
  dayTimes: Record<number, string> | undefined,
  days: number[],
  fallbackTime: string,
  enabled: boolean,
): Record<number, string> | undefined {
  if (!enabled || !dayTimes || days.length === 0) return undefined;
  const next: Record<number, string> = {};
  for (const d of days) {
    const val = (dayTimes[d] ?? "").trim();
    if (val && val !== fallbackTime.trim()) {
      next[d] = val;
    }
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

function EditCard({ student, onClose }: { student: Student; onClose: () => void }) {
  const { t, settings } = useSettings();
  const { account } = useAccount();
  const { profile } = useProfile();
  const { activeStudents, updateStudent, removeStudent, now } = useTutorData();
  const { capabilities } = useSubscription();
  const [draft, setDraft] = useState(student);
  const [customDayTimesOpen, setCustomDayTimesOpen] = useState(() =>
    studentHasCustomDayTimes(student),
  );
  const [portalCopied, setPortalCopied] = useState(false);
  const days = studentWeekdays(draft);
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const durationMin = normalizeDurationMin(draft.durationMin);
  const effectiveDayTimes =
    capabilities.flexibleSchedule && customDayTimesOpen ? draft.dayTimes : undefined;
  const draftForSchedule: Student = useMemo(
    () => ({
      ...draft,
      durationMin,
      dayTimes: effectiveDayTimes,
    }),
    [draft, durationMin, effectiveDayTimes],
  );
  const scheduleConflicts = useMemo(
    () =>
      capabilities.conflictDetection
        ? findRecurringConflictsForStudent(draftForSchedule, activeStudents)
        : [],
    [capabilities.conflictDetection, draftForSchedule, activeStudents],
  );

  const portalEnabled = draft.portalEnabled !== false;
  const effectiveToken = useMemo(
    () => ensureStudentPortalToken(draft.portalToken),
    [draft.portalToken],
  );
  const portalUrl = useMemo(() => {
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    const snap = buildStudentPortalSnapshot({
      student: { ...draftForSchedule, portalToken: effectiveToken, portalEnabled },
      tutorUserId: account?.id,
      tutorName: profile.fullName || profile.nickname || "Digital Tutor",
      tutorSubject: profile.subject,
      tutorEmail: profile.showContacts ? profile.email : "",
      tutorPhone: profile.showContacts ? profile.phone : "",
      currency: settings.currency,
      language: settings.language,
      now,
    });
    return buildStudentPortalUrl({ origin, snapshot: snap });
  }, [
    draftForSchedule,
    effectiveToken,
    portalEnabled,
    account?.id,
    profile,
    settings.currency,
    settings.language,
    now,
  ]);

  const syncPortalTokenAndPublish = (nextDraft: Student) => {
    const uid = account?.id;
    if (!uid || !nextDraft.portalToken) return;
    const snap = buildStudentPortalSnapshot({
      student: nextDraft,
      tutorUserId: uid,
      tutorName: profile.fullName || profile.nickname || "Digital Tutor",
      tutorSubject: profile.subject,
      tutorEmail: profile.showContacts ? profile.email : "",
      tutorPhone: profile.showContacts ? profile.phone : "",
      currency: settings.currency,
      language: settings.language,
      now,
    });
    void publishStudentPortalSnapshot({
      uid,
      sid: nextDraft.id,
      token: nextDraft.portalToken,
      enabled: nextDraft.portalEnabled !== false,
      snapshot: snap,
    });
  };

  const ensureDraftTokenPersisted = () => {
    if (draft.portalToken === effectiveToken && draft.portalEnabled === portalEnabled) {
      return draft;
    }
    const next = { ...draft, portalToken: effectiveToken, portalEnabled };
    setDraft(next);
    updateStudent(student.id, { portalToken: effectiveToken, portalEnabled });
    return next;
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!capabilities.fileUploads || !fileList || fileList.length === 0) return;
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
        <Field
          label={t("f_time")}
          hint={customDayTimesOpen ? undefined : formatTimeInterval(draft.time, durationMin)}
        >
          <input
            type="time"
            className={inputClass}
            value={draft.time}
            onChange={(e) => setDraft({ ...draft, time: e.target.value })}
          />
          {customDayTimesOpen ? (
            <span className="mt-1 block text-[11px] text-muted-foreground">
              {t("f_default_time_note")}
            </span>
          ) : null}
        </Field>
        <Field label={t("f_duration")} asGroup>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-background p-1 ring-1 ring-border">
              {LESSON_DURATION_PRESETS.map((preset) => {
                const active = durationMin === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDraft({ ...draft, durationMin: preset })}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                      active
                        ? "bg-accent text-accent-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={15}
                max={300}
                step={5}
                aria-label={t("f_duration")}
                className="w-20 rounded-xl border border-border bg-background px-3 py-2 text-sm tabular-nums outline-none transition-colors focus:border-accent"
                value={durationMin}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDraft({
                    ...draft,
                    durationMin: Number.isFinite(val) ? val : DEFAULT_LESSON_DURATION_MIN,
                  });
                }}
              />
              <span className="text-xs font-medium text-muted-foreground">{t("min_short")}</span>
            </div>
          </div>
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
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("st_ebooks")}
            </label>
            {!capabilities.fileUploads ? (
              <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                Premium
              </span>
            ) : null}
          </div>
          {capabilities.fileUploads ? (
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
          ) : (
            <Link
              to="/premium"
              data-testid="lock-ebooks"
              className="flex items-center justify-between gap-3 rounded-2xl border border-dashed border-border/80 bg-background/40 px-4 py-3.5 text-xs text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
            >
              <span className="flex items-center gap-2.5">
                <Lock className="size-4 shrink-0 text-accent" />
                <span>{t("prem_lock_ebooks")}</span>
              </span>
              <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-accent-foreground">
                Premium
              </span>
            </Link>
          )}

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
          <Field label={t("f_weekdays")} asGroup>
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const on = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      const nextDays = on ? days.filter((x) => x !== d) : [...days, d].sort();
                      const nextDayTimes = { ...(draft.dayTimes ?? {}) };
                      if (!on && customDayTimesOpen && !nextDayTimes[d]) {
                        nextDayTimes[d] = draft.time;
                      }
                      if (on) {
                        delete nextDayTimes[d];
                      }
                      setDraft({
                        ...draft,
                        weekday: undefined,
                        weekdays: nextDays,
                        dayTimes: nextDayTimes,
                      });
                    }}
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
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted-foreground">{t("weekdays_hint")}</p>
            {days.length > 0 ? (
              capabilities.flexibleSchedule ? (
                <button
                  type="button"
                  aria-pressed={customDayTimesOpen}
                  onClick={() => {
                    const nextOpen = !customDayTimesOpen;
                    setCustomDayTimesOpen(nextOpen);
                    if (!nextOpen) {
                      setDraft((prev) => ({ ...prev, dayTimes: undefined }));
                    } else {
                      setDraft((prev) => {
                        const seeded: Record<number, string> = { ...(prev.dayTimes ?? {}) };
                        for (const d of days) {
                          if (!seeded[d]) seeded[d] = prev.time || "12:00";
                        }
                        return { ...prev, dayTimes: seeded };
                      });
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    customDayTimesOpen
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border text-muted-foreground hover:border-accent/40 hover:text-foreground"
                  }`}
                >
                  <Clock className="size-3.5" />
                  <span>{t("f_custom_day_times")}</span>
                </button>
              ) : (
                <Link
                  to="/premium"
                  data-testid="lock-day-times"
                  title={t("prem_lock_day_times")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/60 px-2.5 py-1 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                >
                  <Lock className="size-3 text-accent" />
                  <span>{t("f_custom_day_times")}</span>
                  <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                    Premium
                  </span>
                </Link>
              )
            ) : null}
          </div>

          {capabilities.flexibleSchedule && customDayTimesOpen && days.length > 0 ? (
            <div className="mt-3 grid gap-2 rounded-xl border border-border/70 bg-background/40 p-3 sm:grid-cols-2">
              {days.map((d) => {
                const dayTime = studentTimeForWeekday(draft, d);
                return (
                  <label
                    key={d}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-surface/60 px-3 py-2"
                  >
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-foreground">
                        {t(`wd_${d}`)}
                      </span>
                      <span className="block text-[11px] tabular-nums text-muted-foreground">
                        {formatTimeInterval(dayTime, durationMin)}
                      </span>
                    </span>
                    <input
                      type="time"
                      aria-label={`${t(`wd_${d}`)} · ${t("f_time")}`}
                      value={dayTime}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setDraft((prev) => ({
                          ...prev,
                          dayTimes: { ...(prev.dayTimes ?? {}), [d]: nextVal },
                        }));
                      }}
                      className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold tabular-nums text-foreground outline-none focus:border-accent"
                    />
                  </label>
                );
              })}
            </div>
          ) : null}

          {scheduleConflicts.length > 0 ? (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 [.light_&]:text-amber-900"
            >
              <div className="flex items-center gap-1.5 font-bold text-amber-300 [.light_&]:text-amber-950">
                <AlertTriangle className="size-4 shrink-0" />
                <span>{t("conflict_title")}</span>
              </div>
              <ul className="mt-1.5 space-y-1 text-amber-200/90 [.light_&]:text-amber-900">
                {scheduleConflicts.map((c, idx) => (
                  <li key={`${c.weekday}-${c.otherId}-${idx}`} className="tabular-nums">
                    {t("conflict_item")
                      .replace("{day}", t(`wd_s${c.weekday}`))
                      .replace("{range}", c.range)
                      .replace("{name}", c.otherName)
                      .replace("{otherRange}", c.otherRange)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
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
        <div className="sm:col-span-2 rounded-xl border border-border/70 bg-background/40 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Link2 className="size-4 shrink-0 text-accent" />
                <span>{t("sp_title")}</span>
                {!capabilities.studentPortal ? (
                  <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                    Premium
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{t("sp_sub")}</p>
            </div>
            {capabilities.studentPortal ? (
              <button
                type="button"
                role="switch"
                aria-checked={portalEnabled}
                aria-label={t("sp_enabled_label")}
                onClick={() => {
                  const nextEnabled = !portalEnabled;
                  const next = {
                    ...draft,
                    portalToken: effectiveToken,
                    portalEnabled: nextEnabled,
                  };
                  setDraft(next);
                  updateStudent(student.id, {
                    portalToken: effectiveToken,
                    portalEnabled: nextEnabled,
                  });
                  syncPortalTokenAndPublish(next);
                }}
                className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                  portalEnabled ? "bg-accent" : "bg-border"
                }`}
              >
                <span
                  className={`size-5 rounded-full bg-background transition-transform ${
                    portalEnabled ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            ) : null}
          </div>

          {!capabilities.studentPortal ? (
            <Link
              to="/premium"
              data-testid="lock-portal-edit"
              className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border/80 bg-surface/60 px-3.5 py-3 text-xs text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
            >
              <span className="flex items-center gap-2">
                <Lock className="size-4 shrink-0 text-accent" />
                <span>{t("prem_lock_portal")}</span>
              </span>
              <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-accent-foreground">
                Premium
              </span>
            </Link>
          ) : (
            <>
              {!portalEnabled ? (
                <p className="mt-2.5 text-xs font-medium text-destructive">
                  {t("sp_disabled_hint")}
                </p>
              ) : null}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const ensured = ensureDraftTokenPersisted();
                    syncPortalTokenAndPublish(ensured);
                    try {
                      await navigator.clipboard.writeText(portalUrl);
                    } catch {
                      /* fallback below */
                    }
                    setPortalCopied(true);
                    toast.success(t("sp_copied"));
                    setTimeout(() => setPortalCopied(false), 2000);
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-accent-foreground transition-opacity hover:opacity-90"
                >
                  {portalCopied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  <span>{portalCopied ? t("sp_copied") : t("sp_copy")}</span>
                </button>

                <a
                  href={portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    const ensured = ensureDraftTokenPersisted();
                    syncPortalTokenAndPublish(ensured);
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-foreground transition-colors hover:border-accent/50 hover:text-accent"
                >
                  <ExternalLink className="size-3.5" />
                  <span>{t("sp_open")}</span>
                </a>

                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(portalUrl)}&text=${encodeURIComponent(
                    buildStudentPortalShareMessage({
                      studentName: draft.name,
                      url: portalUrl,
                      language: settings.language,
                    }),
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    const ensured = ensureDraftTokenPersisted();
                    syncPortalTokenAndPublish(ensured);
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-foreground transition-colors hover:border-accent/50 hover:text-accent"
                >
                  <Send className="size-3.5" />
                  <span>{t("sp_share_tg")}</span>
                </a>

                <button
                  type="button"
                  onClick={() => {
                    const freshToken = generateStudentPortalToken();
                    const next = { ...draft, portalToken: freshToken, portalEnabled: true };
                    setDraft(next);
                    updateStudent(student.id, { portalToken: freshToken, portalEnabled: true });
                    syncPortalTokenAndPublish(next);
                    toast.success(t("sp_rotated"));
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
                >
                  <RefreshCw className="size-3.5" />
                  <span>{t("sp_rotate")}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          onClick={() => {
            const cleanDuration = normalizeDurationMin(draft.durationMin);
            const cleanDayTimes = capabilities.flexibleSchedule
              ? sanitizeDayTimes(draft.dayTimes, days, draft.time, customDayTimesOpen)
              : student.dayTimes;
            const nextDraft: Student = {
              ...draft,
              durationMin: cleanDuration,
              dayTimes: cleanDayTimes,
              ...(capabilities.studentPortal ? { portalToken: effectiveToken, portalEnabled } : {}),
            };
            updateStudent(student.id, nextDraft);
            if (capabilities.studentPortal) {
              syncPortalTokenAndPublish(nextDraft);
            }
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
  const { account } = useAccount();
  const { profile } = useProfile();
  const { students: allStudents, addStudent, updateStudent, now } = useTutorData();
  const { studentLimit, capabilities } = useSubscription();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const students = q ? allStudents.filter((s) => s.name.toLowerCase().startsWith(q)) : allStudents;
  const canAdd = allStudents.length < studentLimit;
  const lockedIds = new Set(allStudents.slice(studentLimit).map((s) => s.id));
  const activeStudents = students.filter((s) => !lockedIds.has(s.id));
  const [editing, setEditing] = useState<string | null>(null);
  const [copiedPortalId, setCopiedPortalId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"students" | "homework">("students");
  const editingStudent = allStudents.find((s) => s.id === editing);
  const cur = CURRENCY_SYMBOL[settings.currency];
  const locale = LOCALES[settings.language];
  const studentConflictsById = useMemo(() => {
    const map = new Map<string, RecurringScheduleConflict[]>();
    if (!capabilities.conflictDetection) return map;
    for (const s of activeStudents) {
      const list = findRecurringConflictsForStudent(s, activeStudents);
      if (list.length > 0) map.set(s.id, list);
    }
    return map;
  }, [activeStudents, capabilities.conflictDetection]);

  const handleQuickCopyPortal = async (s: Student) => {
    if (!capabilities.studentPortal) return;
    const token = ensureStudentPortalToken(s.portalToken);
    const enabled = s.portalEnabled !== false;
    const studentWithToken: Student =
      s.portalToken === token ? s : { ...s, portalToken: token, portalEnabled: enabled };
    if (s.portalToken !== token) {
      updateStudent(s.id, { portalToken: token, portalEnabled: enabled });
    }
    const snap = buildStudentPortalSnapshot({
      student: studentWithToken,
      tutorUserId: account?.id,
      tutorName: profile.fullName || profile.nickname || "Digital Tutor",
      tutorSubject: profile.subject,
      tutorEmail: profile.showContacts ? profile.email : "",
      tutorPhone: profile.showContacts ? profile.phone : "",
      currency: settings.currency,
      language: settings.language,
      now,
    });
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    const url = buildStudentPortalUrl({ origin, snapshot: snap });
    if (account?.id) {
      void publishStudentPortalSnapshot({
        uid: account.id,
        sid: s.id,
        token,
        enabled,
        snapshot: snap,
      });
    }
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      /* ignore clipboard restrictions */
    }
    setCopiedPortalId(s.id);
    toast.success(t("sp_copied"));
    setTimeout(() => setCopiedPortalId((curId) => (curId === s.id ? null : curId)), 2000);
  };

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <SEO
        title={ROUTE_SEO.students[settings.language].title}
        description={ROUTE_SEO.students[settings.language].description}
        path="/students"
        noIndex
      />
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
                  <p className="mt-2 text-xs text-muted-foreground tabular-nums">
                    {s.age} {t("years")} · {s.price.toLocaleString(locale)} {cur} {t("per_lesson")}{" "}
                    (~{paymentAmount(s).toLocaleString(locale)} {cur}
                    {t("st_per_mo_short")}) ·{" "}
                    {studentHasCustomDayTimes(s)
                      ? `${normalizeDurationMin(s.durationMin)} ${t("min_short")}`
                      : `${formatTimeInterval(s.time, s.durationMin)}${
                          normalizeDurationMin(s.durationMin) !== DEFAULT_LESSON_DURATION_MIN
                            ? ` (${normalizeDurationMin(s.durationMin)} ${t("min_short")})`
                            : ""
                        }`}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                    {studentWeekdays(s).length
                      ? studentWeekdays(s)
                          .map((d) =>
                            studentHasCustomDayTimes(s)
                              ? `${t(`wd_s${d}`)} ${formatTimeInterval(studentTimeForWeekday(s, d), s.durationMin)}`
                              : t(`wd_s${d}`),
                          )
                          .join(", ")
                      : t("weekday_none")}

                    {" · "}
                    <span className={studentDebt(s) > 0 ? "font-semibold text-destructive" : ""}>
                      {t("f_debt")}: {studentDebt(s).toLocaleString(locale)} {cur}
                    </span>
                  </p>
                  {(studentConflictsById.get(s.id) ?? []).length > 0 ? (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-amber-400 [.light_&]:text-amber-700">
                      <AlertTriangle className="size-3.5 shrink-0" />
                      <span className="truncate">
                        {t("conflict_title")}:{" "}
                        {studentConflictsById
                          .get(s.id)!
                          .map((c) => `${t(`wd_s${c.weekday}`)} · ${c.otherName}`)
                          .join(", ")}
                      </span>
                    </p>
                  ) : null}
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

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setEditing(s.id)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent sm:min-h-0 sm:px-3"
                    >
                      <Pencil className="size-3.5" />
                      {t("edit")}
                    </button>
                    {capabilities.studentPortal ? (
                      <button
                        type="button"
                        onClick={() => void handleQuickCopyPortal(s)}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent sm:min-h-0 sm:px-3"
                      >
                        {copiedPortalId === s.id ? (
                          <Check className="size-3.5 text-accent" />
                        ) : (
                          <Link2 className="size-3.5" />
                        )}
                        <span>{copiedPortalId === s.id ? t("sp_copied") : t("sp_btn_short")}</span>
                      </button>
                    ) : (
                      <Link
                        to="/premium"
                        title={t("prem_lock_portal")}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground sm:min-h-0 sm:px-3"
                      >
                        <Lock className="size-3 text-accent" />
                        <span>{t("sp_btn_short")}</span>
                        <span className="rounded bg-accent/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-accent">
                          Premium
                        </span>
                      </Link>
                    )}
                  </div>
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
