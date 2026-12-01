import { useCallback, useEffect, useRef, useState } from "react";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import { accountCacheKey, mergeCloudValue } from "./cloud-state-values";
import { findLegacyBrowserData } from "./browser-migration";
import { CLOUD_SYNC_REQUEST_EVENT, notifyCloudSynced } from "./sync-events";

function hasMeaningfulCloudObject(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.keys(value as Record<string, unknown>).length > 0;
}

/** Account-scoped caches; never import a previous account's cache. */
export function useCloudState<T>(key: string, initial: T) {
  const { user, loading } = useAuth();
  const [value, setValue] = useState(initial);
  const [loaded, setLoaded] = useState(false);
  const [syncedScope, setSyncedScope] = useState<string | null | undefined>(undefined);
  const valueRef = useRef(value);
  const initialRef = useRef(initial);
  const scopeRef = useRef<string | null>(null);
  const readyRef = useRef(false);
  const pendingRef = useRef<Promise<void>>(Promise.resolve());
  const mutationVersionRef = useRef(0);
  const currentScopeId = user?.id ?? null;

  const pushToCloud = useCallback(
    (id: string, nextValue: T) => {
      const json = JSON.parse(JSON.stringify(nextValue)) as Json;
      pendingRef.current = pendingRef.current
        .catch(() => undefined)
        .then(async () => {
          try {
            const { error } =
              key === "tutorflow.profile.v1" || key === "tutorflow.settings"
                ? await supabase.from("profiles").upsert({
                    id,
                    ...(key === "tutorflow.profile.v1" ? { profile: json } : { settings: json }),
                    updated_at: new Date().toISOString(),
                  })
                : await supabase.from("user_data").upsert(
                    {
                      user_id: id,
                      key,
                      value: json,
                      updated_at: new Date().toISOString(),
                    },
                    { onConflict: "user_id,key" },
                  );
            if (error) {
              console.warn("Cloud save warning:", error.message || error.code);
            } else {
              notifyCloudSynced(key);
            }
          } catch (saveError) {
            console.warn("Cloud save ignored:", saveError);
          }
        });
      void pendingRef.current.catch((error) => console.error("Cloud save failed", error?.code));
    },
    [key],
  );

  useEffect(() => {
    if (loading) return;
    let active = true;
    const scopeId = user?.id ?? null;
    const scopeEmail = user?.email ?? null;
    const cacheKey = accountCacheKey(key, scopeId);
    scopeRef.current = scopeId;
    readyRef.current = false;
    setLoaded(false);
    let local = initialRef.current;
    try {
      const raw = localStorage.getItem(cacheKey);
      if (raw) local = mergeCloudValue(initialRef.current, JSON.parse(raw), local);
    } catch {
      /* invalid cache */
    }
    valueRef.current = local;
    setValue(local);
    setSyncedScope(scopeId);

    if (!scopeId) {
      readyRef.current = true;
      setLoaded(true);
      return;
    }

    const fetchCloudState = async (isBackgroundRefresh: boolean) => {
      const startVersion = mutationVersionRef.current;
      try {
        await pendingRef.current.catch(() => undefined);
        if (
          !active ||
          scopeRef.current !== scopeId ||
          mutationVersionRef.current !== startVersion
        ) {
          return;
        }
        const column =
          key === "tutorflow.profile.v1"
            ? "profile"
            : key === "tutorflow.settings"
              ? "settings"
              : null;
        const result = column
          ? await supabase
              .from("profiles")
              .select("profile, settings")
              .eq("id", scopeId)
              .maybeSingle()
          : await supabase
              .from("user_data")
              .select("value")
              .eq("user_id", scopeId)
              .eq("key", key)
              .maybeSingle();
        if (
          !active ||
          scopeRef.current !== scopeId ||
          mutationVersionRef.current !== startVersion
        ) {
          return;
        }
        if (result.error) {
          console.error("Cloud data unavailable", result.error.code);
          return;
        }
        const remote =
          result.data &&
          (column
            ? (result.data as { profile: Json; settings: Json })[column]
            : (result.data as { value: Json }).value);

        const remotePopulated = hasMeaningfulCloudObject(remote);
        let candidateLocal = valueRef.current;

        if (!remotePopulated && key === "tutorflow.profile.v1" && typeof window !== "undefined") {
          const legacy = findLegacyBrowserData(window.localStorage, scopeEmail, scopeId);
          if (legacy?.profile) {
            candidateLocal = mergeCloudValue(initialRef.current, legacy.profile, candidateLocal);
          }
        }

        const next = mergeCloudValue(
          initialRef.current,
          remotePopulated ? remote : null,
          candidateLocal,
        );
        valueRef.current = next;
        setValue(next);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(next));
        } catch {
          /* ignore */
        }

        if (!remotePopulated && JSON.stringify(next) !== JSON.stringify(initialRef.current)) {
          pushToCloud(scopeId, next);
        } else if (remotePopulated) {
          notifyCloudSynced(key);
        }
      } catch (err) {
        if (!isBackgroundRefresh) {
          console.error("Cloud data unreachable, using local storage", err);
        }
      } finally {
        if (!isBackgroundRefresh && active && scopeRef.current === scopeId) {
          readyRef.current = true;
          setLoaded(true);
        }
      }
    };

    void fetchCloudState(false);

    const onRefreshTrigger = () => {
      if (document.visibilityState === "hidden") return;
      void fetchCloudState(true);
    };
    const onOnline = () => void fetchCloudState(true);
    const onManualSync = () => void fetchCloudState(true);

    window.addEventListener("focus", onRefreshTrigger);
    document.addEventListener("visibilitychange", onRefreshTrigger);
    window.addEventListener("online", onOnline);
    window.addEventListener(CLOUD_SYNC_REQUEST_EVENT, onManualSync);

    return () => {
      active = false;
      readyRef.current = false;
      window.removeEventListener("focus", onRefreshTrigger);
      document.removeEventListener("visibilitychange", onRefreshTrigger);
      window.removeEventListener("online", onOnline);
      window.removeEventListener(CLOUD_SYNC_REQUEST_EVENT, onManualSync);
    };
  }, [key, user?.id, user?.email, loading, pushToCloud]);

  const save = useCallback(
    (update: T | ((previous: T) => T)) => {
      mutationVersionRef.current += 1;
      if (!readyRef.current) {
        readyRef.current = true;
        setSyncedScope(scopeRef.current);
        setLoaded(true);
      }
      const next =
        typeof update === "function" ? (update as (previous: T) => T)(valueRef.current) : update;
      valueRef.current = next;
      setValue(next);
      const id = scopeRef.current;
      try {
        localStorage.setItem(accountCacheKey(key, id), JSON.stringify(next));
      } catch {
        /* ignore */
      }
      if (id && readyRef.current) {
        pushToCloud(id, next);
      }
      return next;
    },
    [key, pushToCloud],
  );

  const flush = useCallback(() => pendingRef.current, []);
  const scopedValue = syncedScope === currentScopeId ? value : initialRef.current;
  const scopedLoaded = loaded && syncedScope === currentScopeId;
  return { value: scopedValue, save, flush, setValue, loaded: scopedLoaded } as const;
}
