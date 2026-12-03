import { accountCacheKey } from "./cloud-state-values";
import {
  addDays,
  iso,
  lessonsOnDate,
  lessonsToday,
  paymentCycleSummary,
  type Student,
} from "./tutor-data";

export type NotificationLang = "ru" | "uk" | "en" | "zh" | "fr" | "es" | "de";

export type NotificationTab = "alerts" | "news";

export type AlertUrgency = "high" | "medium" | "low";

export type NotificationAlert =
  | {
      id: string;
      kind: "lesson_soon" | "lesson_today" | "lesson_tomorrow" | "lesson_unmarked";
      urgency: AlertUrgency;
      studentId: string;
      studentName: string;
      subject: string;
      time: string;
      durationMin?: number;
      dateKey: string;
      minutesUntil: number | null;
      href: "/dashboard";
    }
  | {
      id: string;
      kind: "payment_overdue" | "payment_due_today" | "payment_partial" | "payment_soon";
      urgency: AlertUrgency;
      studentId: string;
      studentName: string;
      amount: number;
      daysOverdue: number;
      daysUntil: number | null;
      dueDate: string | null;
      href: "/finances";
    }
  | {
      id: string;
      kind: "subscription_expiring";
      urgency: AlertUrgency;
      planName: string;
      daysLeft: number;
      expiresAt: string;
      href: "/premium";
    };

export type NewsArticle = {
  id: string;
  publishedAt: string;
  title: string;
  body: string;
  href?: "/finances" | "/settings" | "/premium" | "/dashboard";
  cta?: string;
};

type LocalizedNewsSeed = {
  id: string;
  publishedAt: string;
  href?: "/finances" | "/settings" | "/premium" | "/dashboard";
  copy: Record<NotificationLang, { title: string; body: string; cta?: string }>;
};

const NEWS_CATALOG: readonly LocalizedNewsSeed[] = [
  {
    id: "news-2026-12-currencies",
    publishedAt: "2026-12-02",
    href: "/settings",
    copy: {
      ru: {
        title: "Новые валюты и авторасчёт тарифов",
        body: "Добавлены 16 мировых валют и автоматический пересчёт стоимости тарифов под вашу валюту в настройках.",
        cta: "Открыть настройки",
      },
      uk: {
        title: "Нові валюти та авторозрахунок тарифів",
        body: "Додано 16 світових валют і автоматичний перерахунок вартості тарифів під вашу валюту в налаштуваннях.",
        cta: "Відкрити налаштування",
      },
      en: {
        title: "16 currencies & dynamic tariff pricing",
        body: "Added popular international currencies with automatic plan pricing conversion in your selected currency.",
        cta: "Open settings",
      },
      zh: {
        title: "新增 16 种货币与动态套餐汇率",
        body: "现已支持 16 种常用国际货币，并在定价页按您的本地货币自动显示套餐价格。",
        cta: "打开设置",
      },
      fr: {
        title: "16 devises et tarifs convertis",
        body: "Ajout de 16 devises internationales avec conversion automatique des tarifs selon votre devise choisie.",
        cta: "Ouvrir les paramètres",
      },
      es: {
        title: "16 monedas y precios dinámicos",
        body: "Se añadieron 16 divisas internacionales con conversión automática de los planes a tu moneda.",
        cta: "Abrir ajustes",
      },
      de: {
        title: "16 Währungen & dynamische Tarifpreise",
        body: "16 internationale Währungen hinzugefügt — Tarifpreise werden automatisch in Ihrer Währung angezeigt.",
        cta: "Einstellungen öffnen",
      },
    },
  },
  {
    id: "news-2026-12-account-controls",
    publishedAt: "2026-12-01",
    href: "/premium",
    copy: {
      ru: {
        title: "Уведомления, отчёты и управление аккаунтом",
        body: "В кабинете появились центр уведомлений, подробные финансовые отчёты и управление аккаунтом в настройках.",
        cta: "Посмотреть тарифы",
      },
      uk: {
        title: "Сповіщення, звіти та керування акаунтом",
        body: "У кабінеті з'явилися центр сповіщень, докладні фінансові звіти та керування акаунтом у налаштуваннях.",
        cta: "Переглянути тарифи",
      },
      en: {
        title: "Notification center, financial reports & account tools",
        body: "Stay on top of upcoming lessons and payments right from the top bar, plus full HTML/CSV financial reports.",
        cta: "View plans",
      },
      zh: {
        title: "通知中心、财务报表与账户管理",
        body: "现在可直接在顶部铃铛查看即将开始的课程与付款提醒，并在财务页导出详细报表。",
        cta: "查看套餐",
      },
      fr: {
        title: "Centre de notifications et rapports financiers",
        body: "Suivez vos prochains cours et paiements depuis la barre supérieure, et exportez vos rapports HTML/CSV.",
        cta: "Voir les offres",
      },
      es: {
        title: "Centro de notificaciones e informes financieros",
        body: "Consulta tus próximas clases y pagos desde la barra superior y exporta informes completos en HTML/CSV.",
        cta: "Ver planes",
      },
      de: {
        title: "Benachrichtigungszentrale & Finanzberichte",
        body: "Behalten Sie bevorstehende Stunden und Zahlungen oben im Blick und exportieren Sie HTML/CSV-Berichte.",
        cta: "Tarife ansehen",
      },
    },
  },
  {
    id: "news-2026-11-workload",
    publishedAt: "2026-11-24",
    href: "/finances",
    copy: {
      ru: {
        title: "Аналитика нагрузки по часам и история оплат",
        body: "Отслеживайте загруженные часы недели, частичные платежи учеников и перенесённые занятия без таблиц.",
        cta: "Открыть финансы",
      },
      uk: {
        title: "Аналітика навантаження за годинами та історія оплат",
        body: "Відстежуйте завантажені години тижня, часткові платежі учнів і перенесені заняття без таблиць.",
        cta: "Відкрити фінанси",
      },
      en: {
        title: "Hourly workload heatmap & payment history",
        body: "Spot your busiest teaching hours, log partial student payments and track rescheduled lessons effortlessly.",
        cta: "Open finances",
      },
      zh: {
        title: "按小时工作量热力图与付款记录",
        body: "直观查看每周高峰时段、分期付款记录与已调课安排，无需再手动制表。",
        cta: "打开财务",
      },
      fr: {
        title: "Charge horaire et historique des paiements",
        body: "Visualisez vos heures les plus chargées, suivez les paiements partiels et les cours reportés.",
        cta: "Ouvrir finances",
      },
      es: {
        title: "Carga horaria e historial de pagos",
        body: "Visualiza tus horas más ocupadas, registra pagos parciales y haz seguimiento de clases reprogramadas.",
        cta: "Abrir finanzas",
      },
      de: {
        title: "Stunden-Auslastung & Zahlungshistorie",
        body: "Erkennen Sie Spitzenzeiten im Stundenplan, erfassen Sie Teilzahlungen und verfolgen Sie Verschiebungen.",
        cta: "Finanzen öffnen",
      },
    },
  },
];

const NOTIF_READ_KEY = "digital-tutor.notif-center-read.v1";

export function notificationReadStorageKey(userId?: string | null): string {
  return accountCacheKey(NOTIF_READ_KEY, userId ?? null);
}

export function loadReadNotificationIds(userId?: string | null): Record<string, true> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(notificationReadStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const clean: Record<string, true> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (v === true && k) clean[k] = true;
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveReadNotificationIds(
  ids: Record<string, true>,
  userId?: string | null,
): Record<string, true> {
  // Bound stored keys to last 200 to prevent unbounded localStorage growth
  const trimmedKeys = Object.keys(ids).slice(-200);
  const trimmed = Object.fromEntries(trimmedKeys.map((k) => [k, true as const]));
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(notificationReadStorageKey(userId), JSON.stringify(trimmed));
    } catch {
      /* ignore */
    }
  }
  return trimmed;
}

export function parseTimeMinutes(time?: string | null): number | null {
  if (!time) return null;
  const match = time.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

export function getLocalizedNews(language: string): NewsArticle[] {
  const lang: NotificationLang =
    language in NEWS_CATALOG[0].copy ? (language as NotificationLang) : "en";
  return NEWS_CATALOG.map((item) => {
    const c = item.copy[lang];
    return {
      id: item.id,
      publishedAt: item.publishedAt,
      title: c.title,
      body: c.body,
      href: item.href,
      cta: c.cta,
    };
  });
}

export function buildNotificationAlerts(params: {
  students: Student[];
  now?: Date;
  subscriptionExpiry?: {
    plan: "free" | "premium" | "pro";
    daysLeft: number;
    expiresAt: string;
  } | null;
}): NotificationAlert[] {
  const { students, now = new Date(), subscriptionExpiry } = params;
  const todayKey = iso(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const urgentItems: NotificationAlert[] = [];
  const upcomingLessons: NotificationAlert[] = [];
  const unmarkedLessons: NotificationAlert[] = [];
  const tomorrowLessons: NotificationAlert[] = [];
  const upcomingPayments: NotificationAlert[] = [];

  if (subscriptionExpiry && subscriptionExpiry.daysLeft <= 3) {
    const planName =
      subscriptionExpiry.plan === "pro"
        ? "Premium Pro"
        : subscriptionExpiry.plan === "premium"
          ? "Premium"
          : "Free";
    urgentItems.push({
      id: `sub:${subscriptionExpiry.plan}:${subscriptionExpiry.expiresAt.slice(0, 10)}`,
      kind: "subscription_expiring",
      urgency: "high",
      planName,
      daysLeft: subscriptionExpiry.daysLeft,
      expiresAt: subscriptionExpiry.expiresAt,
      href: "/premium",
    });
  }

  // Upcoming / unmarked lessons for today (or tomorrow if none remain today)
  const todayPending = lessonsToday(students, now).filter(
    (lesson) => lesson.completedLessons?.[todayKey] == null && !lesson.done,
  );

  for (const lesson of todayPending) {
    const mins = parseTimeMinutes(lesson.time);
    const diff = mins != null ? mins - nowMinutes : null;
    if (diff != null && diff < 0) {
      unmarkedLessons.push({
        id: `lesson:${todayKey}:${lesson.id}:${lesson.time}:unmarked`,
        kind: "lesson_unmarked",
        urgency: "medium",
        studentId: lesson.id,
        studentName: lesson.name,
        subject: lesson.level,
        time: lesson.time,
        durationMin: lesson.durationMin,
        dateKey: todayKey,
        minutesUntil: diff,
        href: "/dashboard",
      });
    } else {
      const soon = diff != null && diff <= 60;
      upcomingLessons.push({
        id: `lesson:${todayKey}:${lesson.id}:${lesson.time}`,
        kind: soon ? "lesson_soon" : "lesson_today",
        urgency: soon ? "high" : "medium",
        studentId: lesson.id,
        studentName: lesson.name,
        subject: lesson.level,
        time: lesson.time,
        durationMin: lesson.durationMin,
        dateKey: todayKey,
        minutesUntil: diff,
        href: "/dashboard",
      });
    }
  }

  if (todayPending.length === 0) {
    const tomorrow = addDays(now, 1);
    const tomorrowKey = iso(tomorrow);
    for (const lesson of lessonsOnDate(students, tomorrow).slice(0, 4)) {
      tomorrowLessons.push({
        id: `lesson:${tomorrowKey}:${lesson.id}:${lesson.time}`,
        kind: "lesson_tomorrow",
        urgency: "low",
        studentId: lesson.id,
        studentName: lesson.name,
        subject: lesson.level,
        time: lesson.time,
        durationMin: lesson.durationMin,
        dateKey: tomorrowKey,
        minutesUntil: null,
        href: "/dashboard",
      });
    }
  }

  // Student payment alerts
  for (const student of students) {
    const cycle = paymentCycleSummary(student, now);
    if (cycle.overdue && cycle.debt > 0) {
      urgentItems.push({
        id: `pay:${student.id}:overdue:${cycle.dueDate ?? "none"}:${cycle.debt}`,
        kind: "payment_overdue",
        urgency: "high",
        studentId: student.id,
        studentName: student.name,
        amount: cycle.debt,
        daysOverdue: cycle.daysOverdue,
        daysUntil: cycle.daysUntilDue,
        dueDate: cycle.dueDate,
        href: "/finances",
      });
    } else if (cycle.status === "due_today" && cycle.remaining > 0) {
      urgentItems.push({
        id: `pay:${student.id}:today:${cycle.dueDate ?? "none"}:${cycle.remaining}`,
        kind: "payment_due_today",
        urgency: "high",
        studentId: student.id,
        studentName: student.name,
        amount: cycle.remaining,
        daysOverdue: 0,
        daysUntil: 0,
        dueDate: cycle.dueDate,
        href: "/finances",
      });
    } else if (cycle.partial && cycle.remaining > 0) {
      upcomingPayments.push({
        id: `pay:${student.id}:partial:${cycle.dueDate ?? "none"}:${cycle.remaining}`,
        kind: "payment_partial",
        urgency: "medium",
        studentId: student.id,
        studentName: student.name,
        amount: cycle.remaining,
        daysOverdue: 0,
        daysUntil: cycle.daysUntilDue,
        dueDate: cycle.dueDate,
        href: "/finances",
      });
    } else if (
      cycle.daysUntilDue !== null &&
      cycle.daysUntilDue >= 1 &&
      cycle.daysUntilDue <= 3 &&
      cycle.remaining > 0
    ) {
      upcomingPayments.push({
        id: `pay:${student.id}:soon:${cycle.dueDate ?? "none"}:${cycle.remaining}`,
        kind: "payment_soon",
        urgency: "medium",
        studentId: student.id,
        studentName: student.name,
        amount: cycle.remaining,
        daysOverdue: 0,
        daysUntil: cycle.daysUntilDue,
        dueDate: cycle.dueDate,
        href: "/finances",
      });
    }
  }

  return [
    ...upcomingLessons.filter((l) => l.urgency === "high"),
    ...urgentItems,
    ...upcomingLessons.filter((l) => l.urgency !== "high"),
    ...unmarkedLessons,
    ...upcomingPayments,
    ...tomorrowLessons,
  ];
}

export function computeUnreadCounts(params: {
  alerts: readonly { id: string }[];
  news: readonly { id: string }[];
  readIds: Record<string, true>;
}): { unreadAlerts: number; unreadNews: number; totalUnread: number } {
  const { alerts, news, readIds } = params;
  const unreadAlerts = alerts.reduce((sum, item) => sum + (readIds[item.id] ? 0 : 1), 0);
  const unreadNews = news.reduce((sum, item) => sum + (readIds[item.id] ? 0 : 1), 0);
  return {
    unreadAlerts,
    unreadNews,
    totalUnread: unreadAlerts + unreadNews,
  };
}
