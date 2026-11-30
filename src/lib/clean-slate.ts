const STORAGE_EPOCH_KEY = "digital-tutor.storage-epoch";
const CURRENT_EPOCH = "2026-11-30-clean-v1";

/**
 * One-time browser storage reset so stale local-mode accounts, cached profiles,
 * and expired auth tokens from earlier sessions are completely cleared once.
 */
export function runOneTimeCleanSlate(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(STORAGE_EPOCH_KEY) === CURRENT_EPOCH) return;

    const toRemoveLocal: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (
        k &&
        (k.startsWith("tutorflow.") || k.startsWith("digital-tutor.") || k.startsWith("sb-"))
      ) {
        toRemoveLocal.push(k);
      }
    }
    for (const k of toRemoveLocal) {
      window.localStorage.removeItem(k);
    }

    const toRemoveSession: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i++) {
      const k = window.sessionStorage.key(i);
      if (k && (k.startsWith("tutorflow.") || k.startsWith("digital-tutor."))) {
        toRemoveSession.push(k);
      }
    }
    for (const k of toRemoveSession) {
      window.sessionStorage.removeItem(k);
    }

    window.localStorage.setItem(STORAGE_EPOCH_KEY, CURRENT_EPOCH);
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

runOneTimeCleanSlate();
