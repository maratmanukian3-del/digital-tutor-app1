import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";

import { useAuth } from "./auth";
import { generateProfileId, isSixDigitProfileId } from "./admin-logic";
import { useCloudState } from "./cloud-store";
import { syncUserWithDirectory } from "./directory-client";

export type Profile = {
  profileId: string;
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
  profileId: "",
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
  const { user } = useAuth();
  const { value: rawProfile, save, flush, loaded } = useCloudState(STORAGE_KEY, DEFAULT_PROFILE);

  const computedProfileId = user?.id ? generateProfileId(user.id) : "";
  const profile = useMemo<Profile>(
    () => ({
      ...rawProfile,
      profileId: isSixDigitProfileId(rawProfile.profileId)
        ? rawProfile.profileId
        : computedProfileId,
    }),
    [rawProfile, computedProfileId],
  );

  useEffect(() => {
    if (!loaded || !user?.id || !user.email) return;
    if (!isSixDigitProfileId(rawProfile.profileId) && computedProfileId) {
      save((prev) => ({ ...prev, profileId: computedProfileId }));
    }
    void syncUserWithDirectory({
      userId: user.id,
      email: user.email,
      fullName: profile.fullName,
      subject: profile.subject,
      city: profile.city,
    });
  }, [
    loaded,
    user?.id,
    user?.email,
    rawProfile.profileId,
    computedProfileId,
    profile.fullName,
    profile.subject,
    profile.city,
    save,
  ]);

  const update = useCallback(
    async (patch: Partial<Profile>) => {
      const next = save((prev) => ({
        ...prev,
        ...patch,
        profileId: isSixDigitProfileId(prev.profileId) ? prev.profileId : computedProfileId,
      }));
      await flush();
      if (user?.id && user.email) {
        void syncUserWithDirectory({
          userId: user.id,
          email: user.email,
          fullName: next.fullName,
          subject: next.subject,
          city: next.city,
        });
      }
    },
    [save, flush, computedProfileId, user?.id, user?.email],
  );

  const bump = useCallback(
    (key: "views" | "clicks") => {
      save((prev) => ({ ...prev, [key]: (Number(prev[key]) || 0) + 1 }));
    },
    [save],
  );
  const reset = useCallback(() => {
    save({ ...DEFAULT_PROFILE, profileId: computedProfileId });
  }, [save, computedProfileId]);

  const value = useMemo<Ctx>(
    () => ({ profile, loaded, update, bump, reset }),
    [profile, loaded, update, bump, reset],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used within ProfileProvider");
  return ctx;
}
