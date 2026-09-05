import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Profile = {
  nickname: string;
  fullName: string;
  /** Предмет, который преподаёт репетитор */
  subject: string;
  age: number;
  city: string;
  email: string;
  phone: string;
  bio: string;
  /** data-URL аватарки */
  avatar: string;
  /** id выбранной эмодзи-аватарки */
  avatarEmoji: string;
  /** Публичный профиль по ссылке */
  publicProfile: boolean;
  showStudents: boolean;
  showHours: boolean;
  showIncome: boolean;
  showContacts: boolean;
  showSubject: boolean;
  /** Просмотры публичного профиля */
  views: number;
  /** Переходы по ссылке */
  clicks: number;
  /** ISO даты начала преподавания */
  teachingSince: string;
};

const DEFAULT_PROFILE: Profile = {
  nickname: "",
  fullName: "",
  subject: "",
  age: 0,
  city: "",
  email: "",
  phone: "",
  bio: "",
  avatar: "",
  avatarEmoji: "",
  publicProfile: false,
  showStudents: true,
  showHours: true,
  showIncome: false,
  showContacts: false,
  showSubject: true,
  views: 0,
  clicks: 0,
  teachingSince: "",
};

const STORAGE_KEY = "tutorflow.profile.v1";

type Ctx = {
  profile: Profile;
  update: (patch: Partial<Profile>) => void;
  /** Увеличить счётчик просмотров или переходов */
  bump: (key: "views" | "clicks") => void;
  reset: () => void;
};

const ProfileContext = createContext<Ctx | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setProfile({ ...DEFAULT_PROFILE, ...(JSON.parse(raw) as Partial<Profile>) });
    } catch {
      /* ignore */
    }
  }, []);

  const update = useCallback((patch: Partial<Profile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const bump = useCallback(
    (key: "views" | "clicks") => {
      setProfile((prev) => {
        const next = { ...prev, [key]: (Number(prev[key]) || 0) + 1 };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    },
    [],
  );

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setProfile(DEFAULT_PROFILE);
  }, []);

  const value = useMemo<Ctx>(() => ({ profile, update, bump, reset }), [profile, update, bump, reset]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used within ProfileProvider");
  return ctx;
}
