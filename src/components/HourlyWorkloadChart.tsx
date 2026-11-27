import { Link } from "@tanstack/react-router";
import { CalendarClock } from "lucide-react";
import { useMemo, useState } from "react";

import { formatIsoToDisplay } from "@/components/ui/date-picker";
import { LOCALES, useSettings } from "@/lib/app-settings";
import { buildHourlyWorkloadMatrix, type Student } from "@/lib/tutor-data";

export function HourlyWorkloadChart({
  students,
  from,
  to,
  cur,
  showHeader = true,
}: {
  students: Student[];
  from: Date;
  to: Date;
  cur: string;
  showHeader?: boolean;
}) {
  const { t, settings } = useSettings();
  const locale = LOCALES[settings.language];
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const matrix = useMemo(
    () => buildHourlyWorkloadMatrix(students, from, to, settings.weekStart),
    [students, from, to, settings.weekStart],
  );

  const selectedCell = selectedKey ? (matrix.cells[selectedKey] ?? null) : null;
  const colsTemplate = `2rem repeat(${matrix.hours.length}, minmax(1.75rem, 1fr))`;

  return (
    <div>
      {showHeader ? (
        <div className="mb-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent/15">
              <CalendarClock className="size-4 text-accent" />
            </div>
            <h2 className="font-display text-lg font-bold sm:text-xl">{t("wl_title")}</h2>
          </div>
          <Link
            to="/finances"
            search={{ tab: "report" }}
            className="shrink-0 text-xs font-semibold text-muted-foreground transition-colors hover:text-accent"
          >
            {t("wl_report_link")}
          </Link>
        </div>
      ) : null}

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{t("wl_heatmap_sub")}</p>
        <span className="shrink-0 text-xs font-bold tabular-nums text-accent">
          {t("wl_lessons_badge").replace("{n}", String(matrix.totalLessons))}
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[540px] space-y-1.5">
          <div className="grid items-center gap-1.5" style={{ gridTemplateColumns: colsTemplate }}>
            <div />
            {matrix.hours.map((hour) => (
              <div
                key={hour}
                className="text-center text-[11px] font-medium tabular-nums text-muted-foreground"
              >
                {hour}
              </div>
            ))}
          </div>

          {matrix.weekdays.map((wd) => (
            <div
              key={wd}
              className="grid items-center gap-1.5"
              style={{ gridTemplateColumns: colsTemplate }}
            >
              <div className="pr-1 text-xs font-semibold text-muted-foreground">
                {t(`wd_s${wd}`)}
              </div>
              {matrix.hours.map((hour) => {
                const key = `${wd}-${hour}`;
                const cell = matrix.cells[key];
                const count = cell?.count ?? 0;
                if (count === 0) {
                  return (
                    <div
                      key={key}
                      className="h-7 rounded-md border border-border/40 bg-background/35"
                    />
                  );
                }

                const ratio = count / matrix.maxCount;
                const intensityClass =
                  ratio <= 0.34
                    ? "bg-accent/70 hover:bg-accent/85"
                    : ratio <= 0.67
                      ? "bg-accent/85 hover:bg-accent"
                      : "bg-accent hover:opacity-95";
                const isSelected = selectedKey === key;

                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`${t(`wd_${wd}`)} ${String(hour).padStart(2, "0")}:00 (${count})`}
                    onClick={() => setSelectedKey(isSelected ? null : key)}
                    className={`flex h-7 w-full cursor-pointer items-center justify-center rounded-md font-display text-xs font-bold tabular-nums text-accent-foreground transition-all ${intensityClass} ${
                      isSelected ? "ring-2 ring-foreground/80" : ""
                    }`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {selectedCell ? (
        <div className="mt-4 rounded-xl border border-border/60 bg-background/40 p-4">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <div className="font-display text-sm font-bold tabular-nums">
              {t(`wd_${selectedCell.weekday}`)} · {String(selectedCell.hour).padStart(2, "0")}:00 ·{" "}
              {t("wl_hour_lessons").replace("{n}", String(selectedCell.count))} ·{" "}
              {selectedCell.income.toLocaleString(locale)} {cur}
            </div>
            <button
              type="button"
              onClick={() => setSelectedKey(null)}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground hover:text-foreground"
            >
              {t("an_close")}
            </button>
          </div>
          <ul className="divide-y divide-border/60">
            {selectedCell.students.map((item, idx) => (
              <li
                key={`${item.id}-${item.date}-${idx}`}
                className="flex items-center justify-between gap-3 py-2 text-xs first:pt-0 last:pb-0"
              >
                <span className="font-semibold text-foreground">{item.name}</span>
                <span className="tabular-nums text-muted-foreground">
                  {formatIsoToDisplay(item.date)} · {item.time}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
