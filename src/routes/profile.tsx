import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BarChart3,
  Camera,
  Check,
  Copy,
  Eye,
  Hash,
  Link2,
  Shield,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { SEO } from "@/components/SEO";
import { useSettings } from "@/lib/app-settings";
import { useAccount } from "@/lib/account";
import { useProfile } from "@/lib/profile";
import { encodePublicProfile, type PublicProfileData } from "@/lib/public-profile";
import { ROUTE_SEO } from "@/lib/seo";
import {
  addDays,
  rangeCount,
  earnedIncome,
  startOfWeek,
  studentWeekdays,
  useTutorData,
  type Student,
} from "@/lib/tutor-data";

/** Количество уроков по дням недели (пн…вс) */
function weekLoad(students: Student[]): number[] {
  const out = [0, 0, 0, 0, 0, 0, 0];
  students.forEach((s) =>
    studentWeekdays(s).forEach((d) => {
      out[(d + 6) % 7] += 1;
    }),
  );
  return out;
}

async function compressAvatar(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(raw);
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - side) / 2);
        const sy = Math.max(0, (img.height - side) / 2);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        try {
          resolve(canvas.toDataURL("image/jpeg", 0.72));
        } catch {
          resolve(raw);
        }
      };
      img.onerror = () => resolve(raw);
      img.src = raw;
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

export const Route = createFileRoute("/profile")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Профиль репетитора — Digital Tutor" },
      {
        name: "description",
        content:
          "Аватар, никнейм, контакты, публичная ссылка на профиль и настройки конфиденциальности.",
      },
      { property: "og:title", content: "Профиль репетитора — Digital Tutor" },
      { property: "og:description", content: "Личные данные, аватар и публичная статистика." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

const inputClass =
  "w-full rounded-lg border border-border bg-background/60 px-3 py-2 text-sm outline-none focus:border-accent";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

function Switch({
  on,
  onChange,
  label,
  hint,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <div className="text-sm font-semibold">{label}</div>
        {hint ? <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div> : null}
      </div>
      <button
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className={`flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${
          on ? "bg-accent" : "bg-border"
        }`}
      >
        <span
          className={`size-5 rounded-full bg-background transition-transform ${
            on ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

function ProfilePage() {
  const { t, settings } = useSettings();
  const { profile, update } = useProfile();
  const { account } = useAccount();
  const { activeStudents: students, now } = useTutorData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const profileId = account?.profileId || profile.profileId;

  const onFile = async (file?: File) => {
    if (!file) return;
    const avatar = await compressAvatar(file);
    if (avatar) update({ avatar });
  };

  const link = useMemo(() => {
    const monthFrom = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthTo = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    void startOfWeek;
    void addDays;
    const data: PublicProfileData = {
      uid: account?.id ?? "",
      subj: profile.showSubject ? profile.subject : null,
      since: profile.teachingSince,
      week: profile.showHours ? weekLoad(students) : null,
      n: profile.fullName || profile.nickname,
      c: profile.city,
      b: profile.bio,
      a: profile.avatar && profile.avatar.length < 8000 ? profile.avatar : "",
      pub: profile.publicProfile,
      cur: settings.currency,
      s: profile.showStudents ? students.length : null,
      h: profile.showHours ? rangeCount(students, monthFrom, monthTo) : null,
      i: profile.showIncome ? earnedIncome(students, monthFrom, monthTo, now) : null,
      e: profile.showContacts ? profile.email : "",
      p: profile.showContacts ? profile.phone : "",
    };
    const origin = typeof window === "undefined" ? "" : window.location.origin;
    return `${origin}/u#${encodePublicProfile(data)}`;
  }, [profile, students, now, settings.currency, account]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <SEO
        title={ROUTE_SEO.profile[settings.language].title}
        description={ROUTE_SEO.profile[settings.language].description}
        type="profile"
        path="/profile"
        noIndex
      />
      <main className="mx-auto max-w-3xl px-3.5 py-6 sm:px-6 sm:py-12">
        <div className="animate-rise flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              {t("profile_title")}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground sm:mt-2">{t("profile_sub")}</p>
          </div>
          {account?.isAdmin ? (
            <Link
              to="/admin"
              className="inline-flex min-h-9 items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-bold text-accent-foreground transition-opacity hover:opacity-90 sm:min-h-0"
            >
              <ShieldCheck className="size-4" />
              {t("admin_open")}
            </Link>
          ) : null}
        </div>

        <section className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-5">
              <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent/10 ring-1 ring-border">
                {profile.avatar ? (
                  <img
                    src={profile.avatar}
                    alt={profile.fullName || t("p_avatar")}
                    className="size-full object-cover"
                  />
                ) : (
                  <UserRound className="size-10 text-accent" />
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground"
                >
                  <Camera className="size-3.5" />
                  {t("p_gallery")}
                </button>
                {profile.avatar ? (
                  <button
                    onClick={() => update({ avatar: "" })}
                    className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    <Trash2 className="size-3.5" />
                    {t("p_remove")}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/50 px-3.5 py-2.5 sm:w-auto sm:flex-nowrap">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <Hash className="size-3 text-accent" />
                    {t("profile_id_label")}
                  </span>
                  {account?.isAdmin ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-bold text-accent">
                      <ShieldCheck className="size-2.5" />
                      {t("admin_badge")}
                    </span>
                  ) : null}
                </div>
                <div
                  data-testid="profile-id-value"
                  className="mt-0.5 font-mono text-lg font-extrabold tracking-widest text-foreground"
                >
                  {profileId || "—"}
                </div>
              </div>
              <button
                type="button"
                aria-label={t("profile_id_copy")}
                onClick={async () => {
                  if (!profileId) return;
                  try {
                    await navigator.clipboard.writeText(profileId);
                  } catch {
                    /* clipboard fallback */
                  }
                  setCopiedId(true);
                  toast.success(`${t("profile_id_copied")}: ${profileId}`);
                  setTimeout(() => setCopiedId(false), 2000);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-accent"
              >
                {copiedId ? (
                  <Check className="size-3.5 text-accent" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copiedId ? t("profile_id_copied") : t("profile_id_copy")}
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Field label={t("p_fullname")}>
              <input
                className={inputClass}
                value={profile.fullName}
                onChange={(e) => update({ fullName: e.target.value })}
              />
            </Field>
            <Field label={t("p_subject")}>
              <input
                className={inputClass}
                placeholder={t("p_subject_hint")}
                value={profile.subject}
                onChange={(e) => update({ subject: e.target.value })}
              />
            </Field>
            <Field label={t("p_age")}>
              <input
                type="number"
                min={0}
                placeholder="0"
                className={inputClass}
                value={profile.age === 0 ? "" : String(profile.age)}
                onChange={(e) => update({ age: Number(e.target.value) || 0 })}
              />
            </Field>
            <Field label={t("p_city")}>
              <input
                className={inputClass}
                value={profile.city}
                onChange={(e) => update({ city: e.target.value })}
              />
            </Field>
            <Field label={t("p_email")}>
              <input
                type="email"
                className={inputClass}
                value={profile.email}
                onChange={(e) => update({ email: e.target.value })}
              />
            </Field>
            <Field label={t("p_phone")}>
              <input
                className={inputClass}
                value={profile.phone}
                onChange={(e) => update({ phone: e.target.value })}
              />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t("p_bio")}>
                <textarea
                  rows={3}
                  className={inputClass}
                  value={profile.bio}
                  onChange={(e) => update({ bio: e.target.value })}
                />
              </Field>
            </div>
          </div>

          <p className="mt-5 text-xs text-muted-foreground">{t("profile_saved")}</p>
        </section>

        <section
          className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8"
          style={{ animationDelay: "0.15s" }}
        >
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Link2 className="size-4 text-accent" />
            {t("share_title")}
          </h2>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">{t("share_hint")}</p>

          <div className="flex flex-wrap items-center gap-2">
            <input
              readOnly
              value={link}
              onFocus={(e) => e.currentTarget.select()}
              className={`${inputClass} min-w-0 flex-1`}
            />
            <button
              onClick={copy}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? t("share_copied") : t("share_copy")}
            </button>
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              {t("share_open")}
            </a>
          </div>

          <div className="mt-6 border-t border-border/60 pt-4">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold">
              <Shield className="size-4 text-accent" />
              {t("privacy_title")}
            </h3>
            <div className="divide-y divide-border/60">
              <Switch
                label={t("privacy_public")}
                hint={t("privacy_public_hint")}
                on={profile.publicProfile}
                onChange={(v) => update({ publicProfile: v })}
              />
              <Switch
                label={t("privacy_students")}
                on={profile.showStudents}
                onChange={(v) => update({ showStudents: v })}
              />
              <Switch
                label={t("privacy_hours")}
                on={profile.showHours}
                onChange={(v) => update({ showHours: v })}
              />
              <Switch
                label={t("privacy_income")}
                on={profile.showIncome}
                onChange={(v) => update({ showIncome: v })}
              />
              <Switch
                label={t("pub_subject")}
                on={profile.showSubject}
                onChange={(v) => update({ showSubject: v })}
              />
              <Switch
                label={t("privacy_contacts")}
                on={profile.showContacts}
                onChange={(v) => update({ showContacts: v })}
              />
            </div>
          </div>

          <div className="mt-6 border-t border-border/60 pt-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
              <BarChart3 className="size-4 text-accent" />
              {t("share_stats")}
            </h3>
            <div className="grid gap-3 sm:grid-cols-1">
              <div className="rounded-xl border border-border/60 p-4">
                <Eye className="size-4 text-accent" />
                <div className="mt-2 font-display text-2xl font-extrabold">{profile.views}</div>
                <div className="text-xs text-muted-foreground">{t("share_views")}</div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
