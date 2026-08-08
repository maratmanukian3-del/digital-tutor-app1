import { createFileRoute } from "@tanstack/react-router";
import { Camera, Trash2, UserRound } from "lucide-react";
import { useRef } from "react";

import { AppNav } from "@/components/AppNav";
import { useSettings } from "@/lib/app-settings";
import { useProfile } from "@/lib/profile";

export const Route = createFileRoute("/profile")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Профиль репетитора — TutorFlow" },
      {
        name: "description",
        content: "Аватар, никнейм, возраст и контакты репетитора в приложении TutorFlow.",
      },
      { property: "og:title", content: "Профиль репетитора — TutorFlow" },
      { property: "og:description", content: "Личные данные и аватар преподавателя." },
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

function ProfilePage() {
  const { t } = useSettings();
  const { profile, update } = useProfile();
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update({ avatar: String(reader.result || "") });
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-background pb-28 text-foreground">
      <AppNav />

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
        <h1 className="animate-rise font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          {t("profile_title")}
        </h1>
        <p className="animate-rise mt-2 text-sm text-muted-foreground">{t("profile_sub")}</p>

        <section className="animate-rise mt-8 rounded-2xl bg-surface p-6 ring-1 ring-border sm:p-8">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent/10 ring-1 ring-border">
              {profile.avatar ? (
                <img
                  src={profile.avatar}
                  alt={profile.nickname || t("p_avatar")}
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
                {t("p_upload")}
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

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <Field label={t("p_nickname")}>
              <input
                className={inputClass}
                value={profile.nickname}
                onChange={(e) => update({ nickname: e.target.value })}
              />
            </Field>
            <Field label={t("p_fullname")}>
              <input
                className={inputClass}
                value={profile.fullName}
                onChange={(e) => update({ fullName: e.target.value })}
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
      </main>
    </div>
  );
}
