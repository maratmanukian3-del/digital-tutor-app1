import { useMemo } from "react";

import { useSettings } from "@/lib/app-settings";
import { usePlural } from "@/lib/plural";
import type { Slot } from "@/lib/tutor-data";

const HOURS = Array.from({ length: 14 }, (_, i) => i + 8);

/** Тепловая карта: сколько уроков начинается в каждый час недели */
export function HourlyLoad({ slots }: { slots: Slot[] }) {
  const { t, settings } = useSettings();
  const plural = usePlural();
  const order = settings.weekStart === "sun" ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 0];

  const { grid, max, total } = useMemo(() => {
    const grid = new Map<string, number>();
    let max = 0;
    let total = 0;
    for (const slot of slots) {
      if (slot.status === "canceled") continue;
      const hour = Number(slot.time.split(":")[0]);
      if (!Number.isFinite(hour)) continue;
      const dow = new Date(`${slot.date}T12:00:00`).getDay();
      const key = `${dow}-${hour}`;
      const next = (grid.get(key) ?? 0) + 1;
      grid.set(key, next);
      max = Math.max(max, next);
      total += 1;
    }
    return { grid, max, total };
  }, [slots]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs text-muted-foreground">{t("feat_hourly_hint")}</p>
        <span className="text-xs font-semibold text-accent">
          {total} {plural.lessons(total)}
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[34rem]">
          <div
            className="grid items-center gap-1"
            style={{ gridTemplateColumns: `2.5rem repeat(${HOURS.length}, minmax(0, 1fr))` }}
          >
            <span />
            {HOURS.map((hour) => (
              <span key={hour} className="text-center text-[10px] text-muted-foreground">
                {hour}
              </span>
            ))}
            {order.map((dow) => (
              <div key={dow} className="contents">
                <span className="pr-1 text-right text-[10px] font-semibold text-muted-foreground">
                  {t(`wd_s${dow}`)}
                </span>
                {HOURS.map((hour) => {
                  const count = grid.get(`${dow}-${hour}`) ?? 0;
                  const intensity = max ? count / max : 0;
                  return (
                    <span
                      key={hour}
                      title={`${t(`wd_s${dow}`)} ${hour}:00 — ${count}`}
                      className="flex h-6 items-center justify-center rounded-[4px] border border-border/40 text-[10px] font-semibold"
                      style={{
                        backgroundColor:
                          count > 0
                            ? `color-mix(in oklab, var(--accent) ${20 + intensity * 70}%, transparent)`
                            : undefined,
                        color: count > 0 ? "var(--accent-foreground)" : undefined,
                      }}
                    >
                      {count > 0 ? count : ""}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
