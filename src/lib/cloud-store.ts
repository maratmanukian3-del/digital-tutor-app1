import { useCallback, useEffect, useRef, useState } from "react";
import type { Json } from "@/integrations/supabase/types";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth";

/** Account-scoped caches; never import a previous account's cache. */
export function useCloudState<T>(key: string, initial: T) {
 const { user, loading } = useAuth();
 const [value, setValue] = useState(initial);
 const [loaded, setLoaded] = useState(false);
 const valueRef = useRef(value);
 const initialRef = useRef(initial);
 const scopeRef = useRef<string | null>(null);
 const readyRef = useRef(false);
 useEffect(() => {
   if (loading) return;
   let active = true;
   const id = user?.id ?? null;
   const cacheKey = id ? `${key}:${id}` : key;
   scopeRef.current = id; readyRef.current = false; setLoaded(false);
   let local = initialRef.current;
   try {
     const raw = localStorage.getItem(cacheKey);
     if (raw) local = { ...local, ...JSON.parse(raw) };
   } catch { /* invalid cache */ }
   valueRef.current = local; setValue(local);
   if (!id) { readyRef.current = true; setLoaded(true); return; }
   void (async () => {
     const column = key === "tutorflow.profile.v1" ? "profile" : key === "tutorflow.settings" ? "settings" : null;
     const result = column
       ? await supabase.from("profiles").select("profile, settings").eq("id", id).maybeSingle()
       : await supabase.from("user_data").select("value").eq("user_id", id).eq("key", key).maybeSingle();
     if (!active || scopeRef.current !== id) return;
     if (result.error) { console.error("Cloud data unavailable", result.error.code); setLoaded(true); return; }
     const remote = result.data && (column ? (result.data as { profile: Json; settings: Json })[column] : (result.data as { value: Json }).value);
     const next = remote && typeof remote === "object" && !Array.isArray(remote) ? { ...initialRef.current, ...remote } as T : local;
     valueRef.current = next; setValue(next);
     localStorage.setItem(cacheKey, JSON.stringify(next));
     readyRef.current = true; setLoaded(true);
   })();
   return () => { active = false; readyRef.current = false; };
 }, [key, user?.id, loading]);
 const save = useCallback((update: T | ((previous: T) => T)) => {
   const next = typeof update === "function" ? (update as (previous: T) => T)(valueRef.current) : update;
   valueRef.current = next; setValue(next);
   const id = scopeRef.current;
   localStorage.setItem(id ? `${key}:${id}` : key, JSON.stringify(next));
   if (id && readyRef.current) {
     const json = JSON.parse(JSON.stringify(next)) as Json;
     const request = key === "tutorflow.profile.v1" || key === "tutorflow.settings"
       ? supabase.from("profiles").update(key === "tutorflow.profile.v1" ? { profile: json } : { settings: json }).eq("id", id)
       : supabase.from("user_data").upsert({ user_id: id, key, value: json, updated_at: new Date().toISOString() });
     void request.then(({ error }) => { if (error) console.error("Cloud save failed", error.code); });
   }
   return next;
 }, [key]);
 return { value, save, setValue, loaded } as const;
}
