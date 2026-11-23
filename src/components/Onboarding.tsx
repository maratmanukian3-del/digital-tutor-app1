import { Check, GraduationCap, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { useSettings } from "@/lib/app-settings";
import { createDemoStudents } from "@/lib/demo-data";
import { useTutorData } from "@/lib/tutor-data";

/**
 * Первый запуск: три шага и демо-данные, чтобы кабинет не встречал пустотой.
 * Показывается один раз; флаг хранится в настройках аккаунта.
 */
export function Onboarding() {
  const { t, settings, update, ready } = useSettings();
  const { students, replaceStudents, addStudent } = useTutorData();
  const [step, setStep] = useState(0);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  // ждём загрузки настроек, иначе первое сохранение может упасть
  if (!mounted || !ready || settings.onboardingDone) return null;

  const finish = () => update({ onboardingDone: true });

  const loadDemo = () => {
    replaceStudents([...students, ...createDemoStudents()]);
    setDemoLoaded(true);
  };

  const addFirst = () => {
    addStudent();
    finish();
  };

  const steps = [
    {
      icon: Sparkles,
      title: t("feat_onboard_1_title"),
      text: t("feat_onboard_1_text"),
    },
    {
      icon: GraduationCap,
      title: t("feat_onboard_2_title"),
      text: t("feat_onboard_2_text"),
    },
    {
      icon: Check,
      title: t("feat_onboard_3_title"),
      text: t("feat_onboard_3_text"),
    },
  ];
  const current = steps[step];
  const Icon = current.icon;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-background/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-surface p-6 ring-1 ring-border sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[11px] font-semibold text-accent">
            {t("feat_onboard_step")} {step + 1} / {steps.length}
          </span>
          <button
            type="button"
            onClick={finish}
            aria-label={t("feat_onboard_skip")}
            className="rounded-full p-1.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-6 flex size-12 items-center justify-center rounded-2xl bg-accent/10">
          <Icon className="size-6 text-accent" />
        </div>
        <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight">
          {current.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{current.text}</p>

        {step === 1 ? (
          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={loadDemo}
              disabled={demoLoaded}
              className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                demoLoaded
                  ? "border-accent/40 bg-accent/10 text-accent"
                  : "border-border hover:border-accent/40 hover:text-accent"
              }`}
            >
              {demoLoaded ? `✓ ${t("feat_demo_loaded")}` : t("feat_load_demo")}
              <span className="mt-1 block text-[11px] font-normal text-muted-foreground">
                {t("feat_demo_hint")}
              </span>
            </button>
            <button
              type="button"
              onClick={addFirst}
              className="w-full rounded-xl border border-dashed border-border px-4 py-3 text-left text-sm font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-accent"
            >
              {t("feat_add_first_student")}
            </button>
          </div>
        ) : null}

        <div className="mt-6 flex items-center gap-2">
          {steps.map((_, index) => (
            <span
              key={index}
              className={`h-1.5 rounded-full transition-all ${
                index === step ? "w-6 bg-accent" : "w-1.5 bg-border"
              }`}
            />
          ))}
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={finish}
              className="rounded-full px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              {t("feat_onboard_skip")}
            </button>
            {step < steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-accent-foreground"
              >
                {t("feat_onboard_next")}
              </button>
            ) : (
              <button
                type="button"
                onClick={finish}
                className="rounded-full bg-accent px-5 py-2 text-xs font-semibold text-accent-foreground"
              >
                {t("feat_onboard_done")}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
