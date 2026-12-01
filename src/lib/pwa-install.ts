import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type InstallPlatform = "android" | "ios" | "desktop";

let runtimeApkUrl = "";

export function configureApkRuntime(url: string | null | undefined) {
  const clean = (url ?? "").trim();
  if (clean) runtimeApkUrl = clean;
}

export function getConfiguredApkUrl(): string {
  const envUrl =
    (typeof import.meta !== "undefined" && import.meta.env?.["VITE_APK_DOWNLOAD_URL"]) || "";
  return (envUrl || runtimeApkUrl).trim();
}

let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(ev: BeforeInstallPromptEvent | null) => void>();

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    cachedDeferredPrompt = e as BeforeInstallPromptEvent;
    promptListeners.forEach((cb) => cb(cachedDeferredPrompt));
  });
  window.addEventListener("appinstalled", () => {
    cachedDeferredPrompt = null;
    promptListeners.forEach((cb) => cb(null));
  });
}

export function evaluateStandaloneDisplayMode({
  inFrame,
  mediaStandalone,
  navigatorStandalone,
}: {
  inFrame: boolean;
  mediaStandalone: boolean;
  navigatorStandalone: boolean;
}): boolean {
  if (inFrame) return false;
  return mediaStandalone || navigatorStandalone;
}

export function isEmbeddedFrame(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isStandaloneDisplayMode(): boolean {
  if (typeof window === "undefined") return false;
  return evaluateStandaloneDisplayMode({
    inFrame: isEmbeddedFrame(),
    mediaStandalone:
      typeof window.matchMedia === "function" &&
      window.matchMedia("(display-mode: standalone)").matches,
    navigatorStandalone:
      (window.navigator as unknown as { standalone?: boolean }).standalone === true,
  });
}

export function detectInstallPlatform(): InstallPlatform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "ios";
  if (/android/.test(ua)) return "android";
  return "desktop";
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>("desktop");

  useEffect(() => {
    setIsInstalled(isStandaloneDisplayMode());
    setPlatform(detectInstallPlatform());
    setDeferredPrompt(cachedDeferredPrompt);

    const onPromptChange = (ev: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(ev);
    };
    const syncDisplayMode = () => {
      setIsInstalled(isStandaloneDisplayMode());
    };
    const onInstalled = () => {
      setDeferredPrompt(null);
      syncDisplayMode();
    };

    const mediaQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(display-mode: standalone)")
        : null;

    promptListeners.add(onPromptChange);
    window.addEventListener("appinstalled", onInstalled);
    mediaQuery?.addEventListener?.("change", syncDisplayMode);

    return () => {
      promptListeners.delete(onPromptChange);
      window.removeEventListener("appinstalled", onInstalled);
      mediaQuery?.removeEventListener?.("change", syncDisplayMode);
    };
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    const target = deferredPrompt ?? cachedDeferredPrompt;
    if (!target) return false;
    await target.prompt();
    const { outcome } = await target.userChoice;
    if (outcome === "accepted") {
      cachedDeferredPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(isStandaloneDisplayMode());
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    platform,
    install,
  };
}
