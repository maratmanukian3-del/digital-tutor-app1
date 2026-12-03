import { useEffect, useRef } from "react";

import { useAccount } from "@/lib/account";
import { useSettings } from "@/lib/app-settings";
import { useProfile } from "@/lib/profile";
import { buildStudentPortalSnapshot } from "@/lib/student-portal";
import { publishStudentPortalSnapshot } from "@/lib/student-portal-client";
import { useTutorData } from "@/lib/tutor-data";

export function StudentPortalSync() {
  const { account } = useAccount();
  const { profile } = useProfile();
  const { settings } = useSettings();
  const { activeStudents, now } = useTutorData();

  const lastPublishedRef = useRef<Record<string, string>>({});
  const uid = account?.id;

  useEffect(() => {
    if (!uid) return;
    const withTokens = activeStudents.filter((s) => Boolean(s.portalToken));
    if (withTokens.length === 0) return;

    const timer = window.setTimeout(() => {
      for (const student of withTokens) {
        const token = student.portalToken!;
        const enabled = student.portalEnabled !== false;
        const snapshot = buildStudentPortalSnapshot({
          student,
          tutorUserId: uid,
          tutorName: profile.fullName || profile.nickname || "Digital Tutor",
          tutorSubject: profile.subject,
          tutorEmail: profile.showContacts ? profile.email : "",
          tutorPhone: profile.showContacts ? profile.phone : "",
          currency: settings.currency,
          language: settings.language,
          now,
        });

        const digest = JSON.stringify({
          ...snapshot,
          upd: "",
        });
        if (lastPublishedRef.current[student.id] === digest) continue;
        lastPublishedRef.current[student.id] = digest;

        void publishStudentPortalSnapshot({
          uid,
          sid: student.id,
          token,
          enabled,
          snapshot,
        });
      }
    }, 800);

    return () => window.clearTimeout(timer);
  }, [
    uid,
    activeStudents,
    profile.fullName,
    profile.nickname,
    profile.subject,
    profile.showContacts,
    profile.email,
    profile.phone,
    settings.currency,
    settings.language,
    now,
  ]);

  return null;
}
