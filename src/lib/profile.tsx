import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useCloudState } from "./cloud-store";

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
  update: (patch: Partial<Profile>) => Promise<void>;
  loaded: boolean;
  /** Увеличить счётчик просмотров или переходов */
  bump: (key: "views" | "clicks") => void;
  reset: () => void;
};

const ProfileContext = createContext<Ctx | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { value: profile, save, flush, loaded } = useCloudState(STORAGE_KEY, DEFAULT_PROFILE);
  const update = useCallback(async (patch: Partial<Profile>) => { save(prev => ({ ...prev, ...patch })); await flush(); }, [save, flush]);
  const bump = useCallback((key: "views" | "clicks") => { save(prev => ({ ...prev, [key]: (Number(prev[key]) || 0) + 1 })); }, [save]);
  const reset = useCallback(() => { save(DEFAULT_PROFILE); }, [save]);

  const value = useMemo<Ctx>(() => ({ profile, loaded, update, bump, reset }), [profile, loaded, update, bump, reset]);
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used within ProfileProvider");
  return ctx;
}
