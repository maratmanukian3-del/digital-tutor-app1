import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type PlanId = "free" | "premium" | "pro";
export type Period = "month" | "year";

export type Subscription = {
  plan: PlanId;
  period: Period;
  startedAt: string | null;
  expiresAt: string | null;
  demo: boolean;
};

const DEFAULT_SUB: Subscription = {
  plan: "free",
  period: "month",
  startedAt: null,
  expiresAt: null,
  demo: true,
};

const STORAGE_KEY = "tutorflow.subscription";

export const PLAN_LIMITS: Record<PlanId, number> = {
  free: 3,
  premium: 7,
  pro: Infinity,
};

type Ctx = {
  sub: Subscription;
  subscribe: (plan: PlanId, period: Period) => void;
  cancel: () => void;
  isPro: boolean;
  isPremium: boolean;
  studentLimit: number;
};

const SubContext = createContext<Ctx | null>(null);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [sub, setSub] = useState<Subscription>(DEFAULT_SUB);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setSub({ ...DEFAULT_SUB, ...(JSON.parse(raw) as Partial<Subscription>) });
    } catch {
      /* ignore */
    }
  }, []);

  const persist = useCallback((next: Subscription) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    setSub(next);
  }, []);

  const subscribe = useCallback(
    (plan: PlanId, period: Period) => {
      const now = new Date();
      const end = new Date(now);
      if (plan === "free") {
        persist({ ...DEFAULT_SUB });
        return;
      }
      if (period === "year") end.setFullYear(end.getFullYear() + 1);
      else end.setMonth(end.getMonth() + 1);
      persist({
        plan,
        period,
        startedAt: now.toISOString(),
        expiresAt: end.toISOString(),
        demo: true,
      });
    },
    [persist],
  );

  const cancel = useCallback(() => persist({ ...DEFAULT_SUB }), [persist]);

  const value = useMemo<Ctx>(
    () => ({
      sub,
      subscribe,
      cancel,
      isPro: sub.plan === "pro",
      isPremium: sub.plan === "premium" || sub.plan === "pro",
      studentLimit: PLAN_LIMITS[sub.plan],
    }),
    [sub, subscribe, cancel],
  );

  return <SubContext.Provider value={value}>{children}</SubContext.Provider>;
}

export function useSubscription() {
  const ctx = useContext(SubContext);
  if (!ctx) throw new Error("useSubscription must be used within SubscriptionProvider");
  return ctx;
}
