import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { useSettings } from "@/lib/app-settings";
import { useSubscription } from "@/lib/subscription";
import { useTutorData } from "@/lib/tutor-data";

const FIRED_KEY = "tutorflow.notifications.fired";

function readFired(): Record<string, true> {
  try {
    return JSON.parse(window.localStorage.getItem(FIRED_KEY) ?? "{}") as Record<string, true>;
  } catch {
    return {};
  }
}

function markFired(key: string) {
  try {
    const next = { ...readFired(), [key]: true as const };
    // держим последние 200 записей, чтобы ключи не росли бесконечно
    const entries = Object.keys(next).slice(-200);
    window.localStorage.setItem(
      FIRED_KEY,
      JSON.stringify(Object.fromEntries(entries.map((k) => [k, true]))),
    );
  } catch {
    /* ignore */
  }
}

export function notify(title: string, body: string) {
  toast(title, { description: body });
  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(title, { body });
    }
  } catch {
    /* ignore */
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (typeof Notification === "undefined") return "denied";
  if (Notification.permission !== "default") return Notification.permission;
  return Notification.requestPermission();
}

/** Фоновый планировщик напоминаний об уроках и оплате (только Premium Pro). */
export function NotificationsRunner() {
  const { settings, t } = useSettings();
  const { lessons } = useTutorData();
  const { isPro } = useSubscription();
  const ref = useRef({ settings, lessons, isPro, t });
  ref.current = { settings, lessons, isPro, t };

  useEffect(() => {
    const tick = () => {
      const { settings: s, lessons: ls, isPro: pro, t: tr } = ref.current;
      if (!pro) return;
      const now = new Date();
      const today = now.toISOString().slice(0, 10);

      if (s.lessonReminderMin > 0) {
        for (const l of ls) {
          if (l.status === "canceled" || l.status === "absent") continue;
          const [h, m] = l.time.split(":").map(Number);
          if (!Number.isFinite(h) || !Number.isFinite(m)) continue;
          const at = new Date(now);
          at.setHours(h, m, 0, 0);
          const fireAt = at.getTime() - s.lessonReminderMin * 60000;
          const diff = now.getTime() - fireAt;
          const key = `lesson:${today}:${l.student.id}:${s.lessonReminderMin}`;
          if (diff >= 0 && diff < 15 * 60000 && !readFired()[key]) {
            markFired(key);
            notify(
              tr("notif_lesson_title"),
              `${l.student.name} · ${l.time} — ${tr("notif_lesson_body").replace(
                "{min}",
                String(s.lessonReminderMin),
              )}`,
            );
          }
        }
      }

      if (s.paymentReminders && now.getDate() === s.paymentDay) {
        const key = `payment:${today.slice(0, 7)}`;
        if (!readFired()[key]) {
          markFired(key);
          notify(tr("notif_payment_title"), tr("notif_payment_body"));
        }
      }
    };

    tick();
    const id = window.setInterval(tick, 60000);
    return () => window.clearInterval(id);
  }, []);

  return null;
}
