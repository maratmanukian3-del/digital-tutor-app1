import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Account = {
  /** уникальный идентификатор аккаунта — используется в публичной ссылке */
  id: string;
  email: string;
  /** демонстрационный пароль (локально) */
  password: string;
  policyAccepted: boolean;
  /** заполнена ли анкета профиля */
  onboarded: boolean;
};

const STORAGE_KEY = "tutorflow.account.v1";
const UNLOCK_KEY = "tutorflow.unlocked";
const SIGNED_OUT_KEY = "tutorflow.signedOut";

function makeId() {
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${Date.now().toString(36)}${rnd}`;
}

type Ctx = {
  account: Account | null;
  /** аккаунт разблокирован в текущей сессии */
  unlocked: boolean;
  ready: boolean;
  /** пользователь явно вышел из аккаунта */
  signedOut: boolean;
  signUp: (email: string, password: string) => Account;
  signIn: (password: string) => boolean;
  /** смена пароля (после восстановления по email) */
  setPassword: (password: string) => void;
  unlock: () => void;
  markOnboarded: () => void;
  signOut: () => void;
};

const AccountContext = createContext<Ctx | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [ready, setReady] = useState(false);
  const [signedOut, setSignedOut] = useState(false);

  const setSession = useCallback((on: boolean) => {
    try {
      if (on) {
        window.sessionStorage.setItem(UNLOCK_KEY, "1");
        window.localStorage.removeItem(SIGNED_OUT_KEY);
      } else {
        window.sessionStorage.removeItem(UNLOCK_KEY);
        window.localStorage.setItem(SIGNED_OUT_KEY, "1");
      }
    } catch {
      /* ignore */
    }
    setUnlocked(on);
    setSignedOut(!on);
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setAccount(JSON.parse(raw) as Account);
      setUnlocked(window.sessionStorage.getItem(UNLOCK_KEY) === "1");
      setSignedOut(window.localStorage.getItem(SIGNED_OUT_KEY) === "1");
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  const persist = useCallback((next: Account | null) => {
    try {
      if (next) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setAccount(next);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      account,
      unlocked,
      ready,
      signedOut,
      signUp: (email, password) => {
        const next: Account = {
          id: account?.id ?? makeId(),
          email,
          password,
          policyAccepted: true,
          onboarded: account?.onboarded ?? false,
        };
        persist(next);
        setSession(true);
        return next;
      },
      signIn: (password) => {
        if (!account || account.password !== password) return false;
        setSession(true);
        return true;
      },
      setPassword: (password) => {
        if (account) persist({ ...account, password });
      },
      unlock: () => setSession(true),
      markOnboarded: () => {
        if (account) persist({ ...account, onboarded: true });
      },
      signOut: () => setSession(false),
    }),
    [account, unlocked, ready, signedOut, persist, setSession],
  );

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useAccount() {
  const ctx = useContext(AccountContext);
  if (!ctx) throw new Error("useAccount must be used within AccountProvider");
  return ctx;
}
