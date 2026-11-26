import * as React from "react";
import { CalendarIcon, X } from "lucide-react";
import { de, enGB, es, fr, ru, uk, zhCN, type Locale } from "date-fns/locale";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { type Language, useSettings } from "@/lib/app-settings";
import { cn } from "@/lib/utils";

const DATE_FNS_LOCALES: Record<Language, Locale> = {
  ru,
  uk,
  en: enGB,
  zh: zhCN,
  fr,
  es,
  de,
};

export interface DatePickerProps {
  value?: string; // ISO: YYYY-MM-DD
  onChange: (value: string | undefined) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export function isoToDate(isoStr?: string): Date | undefined {
  if (!isoStr) return undefined;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoStr);
  if (!match) return undefined;
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  return isNaN(date.getTime()) ? undefined : date;
}

export function dateToIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatIsoToDisplay(isoStr?: string): string {
  if (!isoStr) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoStr);
  if (!match) return isoStr;
  const [, y, m, d] = match;
  return `${d}.${m}.${y}`;
}

export function parseDateInput(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  // Format: DD.MM.YYYY
  const dotParts = trimmed.split(".");
  if (dotParts.length === 3) {
    const day = Number(dotParts[0]);
    const month = Number(dotParts[1]);
    let year = Number(dotParts[2]);
    if (year < 100) year += 2000;
    if (year >= 1970 && year <= 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // Format: DD.MM (defaults to current year)
  if (dotParts.length === 2) {
    const day = Number(dotParts[0]);
    const month = Number(dotParts[1]);
    const year = new Date().getFullYear();
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  // Format: YYYY-MM-DD
  const dashParts = trimmed.split("-");
  if (dashParts.length === 3 && dashParts[0].length === 4) {
    const year = Number(dashParts[0]);
    const month = Number(dashParts[1]);
    const day = Number(dashParts[2]);
    if (year >= 1970 && year <= 2100 && month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  return undefined;
}

export function DatePickerField({
  value,
  onChange,
  placeholder,
  className,
  ariaLabel,
}: DatePickerProps) {
  const { settings, t } = useSettings();
  const [open, setOpen] = React.useState(false);
  const [text, setText] = React.useState(() => formatIsoToDisplay(value));
  const resolvedPlaceholder = placeholder ?? t("dp_placeholder");

  // Sync display text when value changes externally
  React.useEffect(() => {
    setText(formatIsoToDisplay(value));
  }, [value]);

  const selectedDate = React.useMemo(() => isoToDate(value), [value]);

  const handleBlur = () => {
    if (!text.trim()) {
      if (value) onChange(undefined);
      return;
    }
    const parsed = parseDateInput(text);
    if (parsed) {
      if (parsed !== value) onChange(parsed);
      setText(formatIsoToDisplay(parsed));
    } else {
      // Revert if invalid
      setText(formatIsoToDisplay(value));
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  return (
    <div
      className={cn(
        "relative flex items-center w-full rounded-lg border border-border bg-background/60 transition-colors focus-within:border-accent",
        className,
      )}
    >
      <input
        type="text"
        value={text}
        aria-label={ariaLabel}
        placeholder={resolvedPlaceholder}
        onChange={(e) => setText(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="w-full bg-transparent px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none"
      />
      <div className="flex items-center gap-1 pr-2">
        {value ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange(undefined);
              setText("");
            }}
            tabIndex={-1}
            title={t("dp_clear")}
            className="flex size-5 items-center justify-center rounded text-muted-foreground/70 transition-colors hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        ) : null}

        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              tabIndex={-1}
              title={t("dp_open")}
              aria-label={t("dp_open")}
              className="flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:text-accent focus:outline-none"
            >
              <CalendarIcon className="size-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="start"
            sideOffset={4}
            className="w-auto rounded-xl border border-border bg-surface p-3 text-foreground shadow-2xl"
          >
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(day) => {
                if (day) {
                  const isoStr = dateToIso(day);
                  onChange(isoStr);
                  setText(formatIsoToDisplay(isoStr));
                } else {
                  onChange(undefined);
                  setText("");
                }
                setOpen(false);
              }}
              locale={DATE_FNS_LOCALES[settings.language]}
              className="bg-transparent"
              initialFocus
            />
            <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  const todayIso = dateToIso(new Date());
                  onChange(todayIso);
                  setText(formatIsoToDisplay(todayIso));
                  setOpen(false);
                }}
                className="rounded px-2 py-1 font-medium text-accent transition-colors hover:bg-accent/10"
              >
                {t("dp_today")}
              </button>
              {value ? (
                <button
                  type="button"
                  onClick={() => {
                    onChange(undefined);
                    setText("");
                    setOpen(false);
                  }}
                  className="rounded px-2 py-1 font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  {t("dp_clear")}
                </button>
              ) : null}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </div>
  );
}
