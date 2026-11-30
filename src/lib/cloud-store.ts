import { useCallback, useEffect, useRef, useState } from "react";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";
import { accountCacheKey, mergeCloudValue } from "./cloud-state-values";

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
  const currentScopeId = user?.id ?? null;

  useEffect(() => {
    if (loading) return;
    let active = true;
    const scopeId = user?.id ?? null;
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

    void (async () => {
      try {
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
        if (!active || scopeRef.current !== scopeId) return;
        if (result.error) {
          console.error("Cloud data unavailable", result.error.code);
          return;
        }
        const remote =
          result.data &&
          (column
            ? (result.data as { profile: Json; settings: Json })[column]
            : (result.data as { value: Json }).value);
        const next = mergeCloudValue(initialRef.current, remote, local);
        valueRef.current = next;
        setValue(next);
        localStorage.setItem(cacheKey, JSON.stringify(next));
      } catch (err) {
        console.error("Cloud data unreachable, using local storage", err);
      } finally {
        if (active && scopeRef.current === scopeId) {
          readyRef.current = true;
          setLoaded(true);
        }
      }
    })();

    return () => {
      active = false;
      readyRef.current = false;
    };
  }, [key, user?.id, loading]);

  const save = useCallback(
    (update: T | ((previous: T) => T)) => {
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
      localStorage.setItem(accountCacheKey(key, id), JSON.stringify(next));
      if (id && readyRef.current) {
        const json = JSON.parse(JSON.stringify(next)) as Json;
        // Preserve write order; rapid edits must not restore an older value.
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
                  : await supabase.from("user_data").upsert({
                      user_id: id,
                      key,
                      value: json,
                      updated_at: new Date().toISOString(),
                    });
              if (error) {
                console.warn("Cloud save warning:", error.message || error.code);
              }
            } catch (saveError) {
              console.warn("Cloud save ignored:", saveError);
            }
          });
        void pendingRef.current.catch((error) => console.error("Cloud save failed", error?.code));
      }
      return next;
    },
    [key],
  );

  const flush = useCallback(() => pendingRef.current, []);
  const scopedValue = syncedScope === currentScopeId ? value : initialRef.current;
  const scopedLoaded = loaded && syncedScope === currentScopeId;
  return { value: scopedValue, save, flush, setValue, loaded: scopedLoaded } as const;
}
