import { useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";

import { LANGUAGES, type Language } from "@/lib/app-settings";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

const PICKER_LABEL: Record<Language, string> = {
  ru: "Язык",
  uk: "Мова",
  en: "Language",
  zh: "语言",
  fr: "Langue",
  es: "Idioma",
  de: "Sprache",
};

export function LanguagePicker({
  value,
  onChange,
}: {
  value: Language;
  onChange: (language: Language) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = LANGUAGES.find((l) => l.id === value) ?? LANGUAGES[2];
  const pickerLabel = PICKER_LABEL[value] ?? PICKER_LABEL.en;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={pickerLabel}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-accent/70 hover:bg-surface/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring whitespace-nowrap shrink-0"
        >
          <Globe className="size-3.5 text-accent shrink-0" />
          <span>{active.short}</span>
          <ChevronDown
            className={`size-3.5 text-muted-foreground transition-transform duration-150 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        role="listbox"
        aria-label={pickerLabel}
        className="w-48 rounded-2xl border border-border bg-surface/95 p-1.5 text-foreground shadow-2xl shadow-black/40 ring-1 ring-accent/20 backdrop-blur-xl"
      >
        <div className="flex flex-col gap-0.5">
          {LANGUAGES.map((lang) => {
            const selected = lang.id === value;
            return (
              <button
                key={lang.id}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(lang.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  selected
                    ? "bg-accent text-accent-foreground"
                    : "text-foreground/90 hover:bg-accent/15 hover:text-foreground"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`inline-flex min-w-7 items-center justify-center rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      selected
                        ? "bg-accent-foreground/20 text-accent-foreground"
                        : "bg-accent/15 text-accent"
                    }`}
                  >
                    {lang.short}
                  </span>
                  <span>{lang.label}</span>
                </span>
                {selected ? <Check className="size-3.5 shrink-0" /> : null}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
