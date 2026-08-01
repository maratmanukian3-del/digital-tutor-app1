import { useCallback, useEffect, useRef, useState } from "react";

import { supabase } from "@/integrations/supabase/client";

/**
 * Локальное состояние с синхронизацией в облако.
 * Без входа — только localStorage. После входа данные читаются из облака
 * и любые изменения сохраняются в таблицу user_data (по одной строке на ключ).
 */
export function useCloudState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  const userIdRef = useRef<string | null>(null);

  // 1. Локальные данные (мгновенно)
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, [key]);

  // 2. Облако: читаем при входе, пишем локальные данные если в облаке пусто
  useEffect(() => {
    let cancelled = false;

    const sync = async (userId: string | null) => {
      userIdRef.current = userId;
      if (!userId) return;
      const { data } = await supabase
        .from("user_data")
        .select("value")
        .eq("user_id", userId)
        .eq("key", key)
        .maybeSingle();
      if (cancelled) return;
      if (data?.value !== undefined && data?.value !== null) {
        setValue(data.value as T);
        try {
          window.localStorage.setItem(key, JSON.stringify(data.value));
        } catch {
          /* ignore */
        }
      } else {
        // первая синхронизация — заливаем то, что есть локально
        try {
          const raw = window.localStorage.getItem(key);
          if (raw) {
            await supabase
              .from("user_data")
              .upsert({ user_id: userId, key, value: JSON.parse(raw) });
          }
        } catch {
          /* ignore */
        }
      }
    };

    supabase.auth.getSession().then(({ data }) => sync(data.session?.user.id ?? null));

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        sync(session?.user.id ?? null);
      }
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [key]);

  const save = useCallback(
    (next: T) => {
      setValue(next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      const userId = userIdRef.current;
      if (userId) {
        void supabase
          .from("user_data")
          .upsert({ user_id: userId, key, value: next as never, updated_at: new Date().toISOString() });
      }
      return next;
    },
    [key],
  );

  return { value, save, setValue, loaded } as const;
}
