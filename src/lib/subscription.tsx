import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useSettings } from "./app-settings";
import { useAuth } from "./auth";
import {
  daysUntilExpiry,
  effectiveSubscription,
  FREE_SUBSCRIPTION,
  getPlanCapabilities,
  isExpiringSoon,
  isPlanLockedByAdmin,
  subscriptionAdminGrantSignature,
  type Period,
  type PlanCapabilities,
  type PlanId,
  type SubscriptionInfo,
} from "./admin-logic";
import {
  DIRECTORY_UPDATED_EVENT,
  fetchUserDirectoryStatus,
  getLocalUserStatus,
  syncUserWithDirectory,
} from "./directory-client";

export type { PlanId, Period, PlanCapabilities };
export type Subscription = SubscriptionInfo;

export type SubscriptionAdminNotice = {
  signature: string;
  plan: PlanId;
  lifetime: boolean;
  startedAt: string | null;
  expiresAt: string | null;
};

export type SubscriptionExpiryNotice = {
  key: string;
  plan: PlanId;
  daysLeft: number;
  expiresAt: string;
};

const DEFAULT_SUB: Subscription = { ...FREE_SUBSCRIPTION };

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
  capabilities: PlanCapabilities;
  isLockedByAdmin: boolean;
  daysLeft: number | null;
  studentLimit: number;
  adminNotice: SubscriptionAdminNotice | null;
  expiryNotice: SubscriptionExpiryNotice | null;
  dismissAdminNotice: () => void;
  dismissExpiryNotice: () => void;
};

const SubContext = createContext<Ctx | null>(null);

function subStorageKey(userId?: string | null) {
  return userId ? `${STORAGE_KEY}.${userId}` : `${STORAGE_KEY}.guest`;
}

function planLabel(plan: PlanId) {
  if (plan === "pro") return "Premium Pro";
  if (plan === "premium") return "Premium";
  return "Free";
}

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { t } = useSettings();
  const [sub, setSub] = useState<Subscription>(DEFAULT_SUB);
  const [dismissedGrantSig, setDismissedGrantSig] = useState<string | null>(null);
  const [dismissedExpiryKey, setDismissedExpiryKey] = useState<string | null>(null);
  const syncSeqRef = useRef(0);

  useEffect(() => {
    let active = true;
    // Remove legacy unscoped subscription cache so accounts never bleed into each other
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }

    const key = subStorageKey(user?.id);
    let initial = DEFAULT_SUB;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        initial = effectiveSubscription({
          ...DEFAULT_SUB,
          ...(JSON.parse(raw) as Partial<Subscription>),
        });
      }
    } catch {
      /* ignore */
    }

    if (user?.id) {
      const localDir = getLocalUserStatus(user.id, user.email);
      if (localDir?.subscription?.grantedByAdmin) {
        initial = effectiveSubscription(localDir.subscription);
      }
      try {
        setDismissedGrantSig(
          window.localStorage.getItem(`digital-tutor.sub-grant-dismissed.${user.id}`),
        );
        setDismissedExpiryKey(
          window.localStorage.getItem(`digital-tutor.sub-expiry-dismissed.${user.id}`),
        );
      } catch {
        setDismissedGrantSig(null);
        setDismissedExpiryKey(null);
      }
    } else {
      setDismissedGrantSig(null);
      setDismissedExpiryKey(null);
    }

    setSub(initial);

    if (!user?.id) return;

    const refreshFromDirectory = async () => {
      const seqAtStart = syncSeqRef.current;
      const status = await fetchUserDirectoryStatus(user.id, user.email);
      if (!active || !status?.subscription || syncSeqRef.current !== seqAtStart) return;
      const next = effectiveSubscription(status.subscription);
      setSub((prev) => {
        const changed =
          next.plan !== prev.plan ||
          next.period !== prev.period ||
          next.expiresAt !== prev.expiresAt ||
          Boolean(next.grantedByAdmin) !== Boolean(prev.grantedByAdmin) ||
          Boolean(next.lifetime) !== Boolean(prev.lifetime);
        if (
          status.subscription.grantedByAdmin ||
          prev.grantedByAdmin ||
          (changed &&
            (prev.plan === "free" ||
              status.subscription.startedAt !== null ||
              next.plan === "free"))
        ) {
          try {
            window.localStorage.setItem(key, JSON.stringify(next));
          } catch {
            /* ignore */
          }
          return next;
        }
        return effectiveSubscription(prev);
      });
    };

    void refreshFromDirectory();

    const onUpdated = () => {
      const localDir = getLocalUserStatus(user.id, user.email);
      if (localDir?.subscription) {
        const next = effectiveSubscription(localDir.subscription);
        setSub((prev) => {
          if (localDir.subscription.grantedByAdmin || prev.grantedByAdmin) {
            try {
              window.localStorage.setItem(key, JSON.stringify(next));
            } catch {
              /* ignore */
            }
            return next;
          }
          return effectiveSubscription(prev);
        });
      }
      void refreshFromDirectory();
    };

    const expiryTimer = window.setInterval(() => {
      setSub((prev) => {
        const next = effectiveSubscription(prev);
        if (
          next.plan !== prev.plan ||
          Boolean(next.grantedByAdmin) !== Boolean(prev.grantedByAdmin)
        ) {
          try {
            window.localStorage.setItem(key, JSON.stringify(next));
          } catch {
            /* ignore */
          }
          return next;
        }
        return prev;
      });
    }, 30_000);

    window.addEventListener(DIRECTORY_UPDATED_EVENT, onUpdated);
    window.addEventListener("focus", onUpdated);
    return () => {
      active = false;
      window.clearInterval(expiryTimer);
      window.removeEventListener(DIRECTORY_UPDATED_EVENT, onUpdated);
      window.removeEventListener("focus", onUpdated);
    };
  }, [user?.id, user?.email]);

  const grantSig = subscriptionAdminGrantSignature(sub);
  const daysLeft = daysUntilExpiry(sub);
  const expiringSoon = isExpiringSoon(sub);
  const expiryKey =
    expiringSoon && sub.expiresAt ? `${sub.plan}:${sub.expiresAt.slice(0, 10)}` : null;

  // Fire expiration reminder toast once per day when <= 3 days remain
  useEffect(() => {
    if (!user?.id || !expiringSoon || !expiryKey || daysLeft === null) return;
    const today = new Date().toISOString().slice(0, 10);
    const toastKey = `digital-tutor.sub-expiry-toasted.${user.id}`;
    const expected = `${expiryKey}:${today}`;
    try {
      if (window.localStorage.getItem(toastKey) === expected) return;
      window.localStorage.setItem(toastKey, expected);
      toast.warning(
        t("sub_expiring_title")
          .replace("{plan}", planLabel(sub.plan))
          .replace("{days}", String(daysLeft)),
      );
    } catch {
      /* ignore */
    }
  }, [user?.id, expiringSoon, expiryKey, daysLeft, sub.plan, t]);

  const adminNotice = useMemo<SubscriptionAdminNotice | null>(() => {
    if (!user?.id || !grantSig || dismissedGrantSig === grantSig) return null;
    return {
      signature: grantSig,
      plan: sub.plan,
      lifetime: Boolean(sub.lifetime),
      startedAt: sub.startedAt,
      expiresAt: sub.expiresAt,
    };
  }, [user?.id, grantSig, dismissedGrantSig, sub.plan, sub.lifetime, sub.startedAt, sub.expiresAt]);

  const expiryNotice = useMemo<SubscriptionExpiryNotice | null>(() => {
    if (!user?.id || !expiringSoon || !expiryKey || !sub.expiresAt || daysLeft === null)
      return null;
    if (dismissedExpiryKey === expiryKey) return null;
    return {
      key: expiryKey,
      plan: sub.plan,
      daysLeft,
      expiresAt: sub.expiresAt,
    };
  }, [user?.id, expiringSoon, expiryKey, sub.plan, sub.expiresAt, daysLeft, dismissedExpiryKey]);

  const dismissAdminNotice = useCallback(() => {
    if (!user?.id || !grantSig) return;
    setDismissedGrantSig(grantSig);
    try {
      window.localStorage.setItem(`digital-tutor.sub-grant-dismissed.${user.id}`, grantSig);
    } catch {
      /* ignore */
    }
  }, [user?.id, grantSig]);

  const dismissExpiryNotice = useCallback(() => {
    if (!user?.id || !expiryKey) return;
    setDismissedExpiryKey(expiryKey);
    try {
      window.localStorage.setItem(`digital-tutor.sub-expiry-dismissed.${user.id}`, expiryKey);
    } catch {
      /* ignore */
    }
  }, [user?.id, expiryKey]);

  const currentSub = useMemo(() => effectiveSubscription(sub), [sub]);
  const locked = isPlanLockedByAdmin(currentSub);

  const persist = useCallback(
    (next: Subscription) => {
      syncSeqRef.current += 1;
      const key = subStorageKey(user?.id);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      setSub(next);
      if (user?.id && user.email) {
        void syncUserWithDirectory({
          userId: user.id,
          email: user.email,
          subscription: next,
        });
      }
    },
    [user?.id, user?.email],
  );

  const subscribe = useCallback(
    (plan: PlanId, period: Period) => {
      if (isPlanLockedByAdmin(sub)) {
        toast.info(t("sub_locked_toast_switch"));
        return;
      }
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
        grantedByAdmin: false,
        lifetime: false,
      });
    },
    [persist, sub, t],
  );

  const cancel = useCallback(() => {
    if (isPlanLockedByAdmin(sub)) {
      toast.info(t("sub_locked_toast_cancel"));
      return;
    }
    persist({ ...DEFAULT_SUB });
  }, [persist, sub, t]);

  const capabilities = useMemo(() => getPlanCapabilities(currentSub.plan), [currentSub.plan]);

  const value = useMemo<Ctx>(
    () => ({
      sub: currentSub,
      subscribe,
      cancel,
      isPro: currentSub.plan === "pro",
      isPremium: currentSub.plan === "premium" || currentSub.plan === "pro",
      capabilities,
      isLockedByAdmin: locked,
      daysLeft,
      studentLimit: PLAN_LIMITS[currentSub.plan],
      adminNotice,
      expiryNotice,
      dismissAdminNotice,
      dismissExpiryNotice,
    }),
    [
      currentSub,
      subscribe,
      cancel,
      capabilities,
      locked,
      daysLeft,
      adminNotice,
      expiryNotice,
      dismissAdminNotice,
      dismissExpiryNotice,
    ],
  );

  return <SubContext.Provider value={value}>{children}</SubContext.Provider>;
}

export function useSubscription() {
  const ctx = useContext(SubContext);
  if (!ctx) throw new Error("useSubscription must be used within SubscriptionProvider");
  return ctx;
}
