export const CLOUD_SYNC_REQUEST_EVENT = "digital-tutor:cloud-sync-request";
export const CLOUD_SYNC_DONE_EVENT = "digital-tutor:cloud-sync-done";

export function requestCloudSync() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(CLOUD_SYNC_REQUEST_EVENT));
}

export function notifyCloudSynced(source: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(CLOUD_SYNC_DONE_EVENT, { detail: { source, at: new Date().toISOString() } }),
  );
}
