import { Link } from "@tanstack/react-router";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";

import { LanguagePicker } from "@/components/LanguagePicker";
import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { useSettings } from "@/lib/app-settings";
import { legalDocument, legalNavCopy, type LegalDocId } from "@/lib/legal-content";

const DOC_ROUTES: { id: LegalDocId; to: "/terms" | "/privacy" | "/refund" }[] = [
  { id: "terms", to: "/terms" },
  { id: "privacy", to: "/privacy" },
  { id: "refund", to: "/refund" },
];

export function LegalDocumentPage({ docId }: { docId: LegalDocId }) {
  const { settings, update } = useSettings();
  const doc = legalDocument(docId, settings.language);
  const nav = legalNavCopy(settings.language);
  const heading = doc.title.replace(/\s*—\s*Digital Tutor$/, "");

  const tabLabel = (id: LegalDocId) => {
    if (id === "terms") return nav.tabTerms;
    if (id === "privacy") return nav.tabPrivacy;
    return nav.tabRefund;
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEO title={doc.title} description={doc.description} path={`/${docId}`} noIndex={false} />

      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:border-accent/40 hover:text-foreground"
            >
              <ArrowLeft className="size-3.5 shrink-0" />
              <span className="truncate">{nav.backHome}</span>
            </Link>
            <span className="hidden truncate font-display text-base font-bold tracking-tight sm:inline">
              Digital Tutor
            </span>
          </div>
          <LanguagePicker value={settings.language} onChange={(language) => update({ language })} />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
            <ShieldCheck className="size-4" />
            <span>{nav.allDocs}</span>
          </div>
          <nav aria-label={nav.allDocs} className="flex flex-wrap gap-1.5">
            {DOC_ROUTES.map((item) => {
              const active = item.id === docId;
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-accent text-accent-foreground"
                      : "border border-border bg-surface text-muted-foreground hover:border-accent/40 hover:text-foreground"
                  }`}
                >
                  {tabLabel(item.id)}
                </Link>
              );
            })}
          </nav>
        </div>

        <article className="animate-rise rounded-3xl bg-surface p-6 ring-1 ring-border sm:p-10">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <FileText className="size-3.5 text-accent" />
            <span>{doc.updated}</span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
            {heading}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {doc.intro}
          </p>

          <div className="mt-8 space-y-6 border-t border-border/60 pt-8">
            {doc.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-base font-bold text-foreground sm:text-lg">
                  {section.heading}
                </h2>
                <div className="mt-2.5 space-y-2.5">
                  {section.body.map((paragraph, idx) => (
                    <p
                      key={idx}
                      className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </article>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/60 bg-surface p-5">
          <div className="text-sm font-semibold">{nav.supportLabel}</div>
          <Button
            asChild
            size="sm"
            className="rounded-full bg-accent text-xs font-semibold text-accent-foreground hover:bg-accent/90"
          >
            <a
              href="https://t.me/Digital_tutorl_support_bot"
              target="_blank"
              rel="noopener noreferrer"
            >
              {nav.supportBtn}
            </a>
          </Button>
        </div>
      </main>
    </div>
  );
}
