import { useEffect, useState } from "react";

import { LOCALES, useSettings } from "@/lib/app-settings";
import { useProfile } from "@/lib/profile";
import { timeZoneForCity } from "@/lib/timezones";

/** Блок с текущей датой и временем (часовой пояс берётся из города профиля) */
export function Clock() {
  const { settings, t } = useSettings();
  const { profile } = useProfile();
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    if (!settings.showClock) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, [settings.showClock]);

  if (!settings.showClock || !now) return null;

  const locale = LOCALES[settings.language];
  const timeZone = timeZoneForCity(profile.city);
  const date = now.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    weekday: "short",
    timeZone,
  });
  const time = now.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  });

  return (
    <div className="shrink-0 rounded-full border border-border/70 bg-surface/80 px-2.5 py-1.5 text-right leading-tight sm:px-3">
      <div className="hidden text-[10px] uppercase tracking-wider text-muted-foreground sm:block">
        {t("clock_label")}
      </div>
      <div className="text-xs font-semibold tabular-nums">
        {time}
        <span className="hidden text-muted-foreground sm:inline"> · {date}</span>
      </div>
    </div>
  );
}
