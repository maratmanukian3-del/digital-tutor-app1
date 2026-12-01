import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  RefreshCw,
  Smartphone,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";

import { isSupabaseCloudConfigured } from "@/integrations/supabase/client";
import { useAccount } from "@/lib/account";
import { appSyncCopy } from "@/lib/app-sync-copy";
import { useSettings } from "@/lib/app-settings";
import { findLegacyBrowserData } from "@/lib/browser-migration";
import { getConfiguredApkUrl, usePWAInstall } from "@/lib/pwa-install";
import { requestCloudSync } from "@/lib/sync-events";
import { useTutorData } from "@/lib/tutor-data";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function InstallAppTrigger({ variant = "button" }: { variant?: "landing" | "button" }) {
  const { settings } = useSettings();
  const copy = appSyncCopy(settings.language);
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [apkUrl, setApkUrl] = useState("");

  useEffect(() => {
    setApkUrl(getConfiguredApkUrl());
  }, []);

  if (isInstalled && !apkUrl) {
    if (variant === "landing") return null;
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-400">
        <CheckCircle2 className="size-3.5" />
        {copy.installedBadge}
      </span>
    );
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setGuideOpen(true);
  };

  const guideText =
    platform === "ios"
      ? copy.guideIos
      : platform === "android"
        ? copy.guideAndroid
        : copy.guideDesktop;

  return (
    <>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {!isInstalled ? (
          variant === "landing" ? (
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface/80 px-5 py-3 text-xs font-semibold text-foreground transition-colors hover:border-accent/60 hover:bg-surface"
            >
              <Download className="size-3.5 text-accent" />
              {copy.installBtn}
            </button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={() => void handleInstallClick()}
              className="rounded-full bg-accent text-xs font-semibold text-accent-foreground hover:bg-accent/90"
            >
              <Download className="mr-1.5 size-3.5" />
              {copy.installBtn}
            </Button>
          )
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-400">
            <CheckCircle2 className="size-3.5" />
            {copy.installedBadge}
          </span>
        )}

        {apkUrl ? (
          <a
            href={apkUrl}
            download="DigitalTutor.apk"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-accent/60"
          >
            <Smartphone className="size-3.5 text-accent" />
            {copy.downloadApkBtn}
          </a>
        ) : null}
      </div>

      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-md rounded-3xl border border-border bg-surface p-6 text-foreground shadow-2xl">
          <DialogHeader>
            <div className="mx-auto mb-2 flex size-11 items-center justify-center rounded-2xl bg-accent/15 text-accent ring-1 ring-accent/30">
              <Smartphone className="size-5" />
            </div>
            <DialogTitle className="text-center font-display text-lg font-extrabold">
              {copy.guideTitle}
            </DialogTitle>
            <DialogDescription className="pt-2 text-center text-sm leading-relaxed text-muted-foreground">
              {guideText}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-3 flex-col gap-2 sm:flex-col">
            {apkUrl ? (
              <Button
                asChild
                className="w-full rounded-xl bg-accent font-semibold text-accent-foreground"
              >
                <a href={apkUrl} download="DigitalTutor.apk">
                  <Download className="mr-1.5 size-4" />
                  {copy.downloadApkBtn}
                </a>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => setGuideOpen(false)}
              className="w-full rounded-xl"
            >
              {copy.guideClose}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function AppAndSyncSection() {
  const { settings } = useSettings();
  const { account } = useAccount();
  const { syncNow } = useTutorData();
  const copy = appSyncCopy(settings.language);
  const [syncing, setSyncing] = useState(false);
  const [legacyCount, setLegacyCount] = useState(0);
  const cloudReady = isSupabaseCloudConfigured();

  useEffect(() => {
    if (typeof window === "undefined" || !account?.id || !account?.email) {
      setLegacyCount(0);
      return;
    }
    const migrated =
      window.localStorage.getItem(`digital-tutor.migrated-students.${account.id}`) === "true";
    if (migrated) {
      setLegacyCount(0);
      return;
    }
    const legacy = findLegacyBrowserData(window.localStorage, account.email, account.id);
    setLegacyCount(legacy?.students.length ?? 0);
  }, [account?.id, account?.email]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      requestCloudSync();
      await syncNow();
      toast.success(copy.syncDoneToast);
    } finally {
      setSyncing(false);
    }
  };

  const handleMigrate = async () => {
    if (!account?.id) return;
    setSyncing(true);
    try {
      window.localStorage.removeItem(`digital-tutor.migrated-students.${account.id}`);
      await syncNow();
      setLegacyCount(0);
      toast.success(copy.migrateDoneToast);
    } finally {
      setSyncing(false);
    }
  };

  return (
    <section
      className="animate-rise mt-5 rounded-2xl bg-surface p-4 ring-1 ring-border sm:mt-6 sm:p-8"
      style={{ animationDelay: "0.22s" }}
    >
      <h2 className="mb-1 flex items-center gap-2 font-display text-lg font-bold">
        <Smartphone className="size-4 text-accent" />
        {copy.sectionTitle}
      </h2>
      <p className="mb-4 text-xs leading-relaxed text-muted-foreground">{copy.sectionHint}</p>

      <div className="divide-y divide-border/60">
        <div className="flex flex-col items-start gap-2.5 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <div className="text-sm font-semibold">{copy.installBtn}</div>
          </div>
          <div className="shrink-0">
            <InstallAppTrigger variant="button" />
          </div>
        </div>

        <div className="flex flex-col items-start gap-2.5 py-4 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold">
              {cloudReady ? (
                <Cloud className="size-4 text-emerald-400" />
              ) : (
                <CloudOff className="size-4 text-amber-400" />
              )}
              <span>{copy.syncTitle}</span>
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {cloudReady
                ? `${copy.syncCloudHint}${account?.email ? ` (${account.email})` : ""}`
                : copy.syncLocalHint}
            </div>
          </div>
          {account ? (
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleSync()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:border-accent/60 disabled:opacity-60"
            >
              <RefreshCw className={`size-3.5 ${syncing ? "animate-spin" : ""}`} />
              {copy.syncNowBtn}
            </button>
          ) : null}
        </div>

        {legacyCount > 0 ? (
          <div className="flex flex-col items-start gap-2.5 py-4 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <UploadCloud className="size-4 text-accent" />
                <span>{copy.migrateTitle}</span>
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {copy.migrateHint.replace("{count}", String(legacyCount))}
              </div>
            </div>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleMigrate()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <UploadCloud className="size-3.5" />
              {copy.migrateBtn}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
