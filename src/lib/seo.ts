import type { Language } from "./app-settings";
import type { FaqGroup } from "./faq";
import type { Plan } from "./plan-content";

export const SITE_NAME = "Digital Tutor";
export const DEFAULT_OG_IMAGE = "/icons/icon-512.png";
export const DEFAULT_OG_IMAGE_WIDTH = "512";
export const DEFAULT_OG_IMAGE_HEIGHT = "512";

export const OG_LOCALE_BY_LANGUAGE: Record<Language, string> = {
  ru: "ru_RU",
  uk: "uk_UA",
  en: "en_US",
  zh: "zh_CN",
  fr: "fr_FR",
  es: "es_ES",
  de: "de_DE",
};

export const HTML_LANG_BY_LANGUAGE: Record<Language, string> = {
  ru: "ru",
  uk: "uk",
  en: "en",
  zh: "zh-CN",
  fr: "fr",
  es: "es",
  de: "de",
};

export interface PageSeoCopy {
  title: string;
  description: string;
  keywords: string;
  imageAlt: string;
}

export const LANDING_SEO: Record<Language, PageSeoCopy> = {
  ru: {
    title: "Digital Tutor — CRM и учёт уроков для репетиторов",
    description:
      "Ведите расписание уроков, карточки учеников, домашние задания, оплаты и расчёт дохода репетитора в одном приложении. До 3 учеников бесплатно.",
    keywords:
      "учет уроков репетитора, CRM для репетиторов, расписание репетитора, учет учеников и оплат, калькулятор дохода репетитора, приложение для преподавателя, Digital Tutor",
    imageAlt: "Digital Tutor — приложение учёта уроков и дохода для репетиторов",
  },
  uk: {
    title: "Digital Tutor — CRM та облік уроків для репетиторів",
    description:
      "Ведіть розклад занять, картки учнів, домашні завдання, оплати та автоматичний підрахунок доходу репетитора в одному застосунку. До 3 учнів безкоштовно.",
    keywords:
      "облік уроків репетитора, CRM для репетиторів, розклад репетитора, облік учнів і оплат, дохід репетитора, застосунок для викладача, Digital Tutor",
    imageAlt: "Digital Tutor — застосунок обліку уроків і доходу для репетиторів",
  },
  en: {
    title: "Digital Tutor — Tutor CRM, Lesson & Income Tracker",
    description:
      "Manage tutoring schedules, student cards, homework assignments, payments, and automatic lesson income tracking in one workspace. Free for up to 3 students.",
    keywords:
      "tutor CRM, lesson tracker, private tutor schedule app, student payment tracker, tutoring income calculator, Digital Tutor",
    imageAlt: "Digital Tutor — Tutor schedule, student and income workspace",
  },
  zh: {
    title: "Digital Tutor — 导师课表、学生与收入管理平台",
    description:
      "在一个应用中高效管理您的辅导课表、学生档案、家庭作业、学费记录与每节课收入统计。支持最多 3 名学生免费使用。",
    keywords: "家教管理系统, 导师课表, 学生收费管理, 辅导老师工具, 课程收入统计, Digital Tutor",
    imageAlt: "Digital Tutor — 导师课程、学生与收入管理平台",
  },
  fr: {
    title: "Digital Tutor — CRM, cours et revenus pour professeurs",
    description:
      "Centralisez votre emploi du temps, vos fiches élèves, les devoirs, les paiements et le suivi automatique de vos revenus de professeur. Gratuit jusqu'à 3 élèves.",
    keywords:
      "logiciel professeur particulier, gestion cours particuliers, suivi paiements élèves, planning tuteur, Digital Tutor",
    imageAlt: "Digital Tutor — Gestion de cours, élèves et revenus",
  },
  es: {
    title: "Digital Tutor — CRM, clases e ingresos para profesores",
    description:
      "Organiza tu horario de clases particulares, fichas de alumnos, tareas, pagos y cálculo automático de ingresos en una sola app. Gratis hasta 3 alumnos.",
    keywords:
      "app para profesores particulares, control de clases y pagos, horario tutor, gestión de alumnos, Digital Tutor",
    imageAlt: "Digital Tutor — Gestión de clases, alumnos e ingresos",
  },
  de: {
    title: "Digital Tutor — Stundenplan, Schüler & Einnahmen für Tutoren",
    description:
      "Verwalten Sie Stundenpläne, Schülerprofile, Hausaufgaben, Zahlungen und automatische Einnahmenübersichten in einer App. Bis zu 3 Schüler kostenlos.",
    keywords:
      "Nachhilfe Verwaltung App, Stundenplan Nachhilfelehrer, Schüler Zahlungen verfolgen, Tutor CRM, Digital Tutor",
    imageAlt: "Digital Tutor — Unterricht, Schüler und Einnahmen verwalten",
  },
};

export const PREMIUM_SEO: Record<Language, PageSeoCopy> = {
  ru: {
    title: "Тарифы Digital Tutor — Free, Premium и Premium Pro",
    description:
      "Сравните тарифы Digital Tutor для репетиторов: Free до 3 учеников бесплатно, Premium до 7 учеников и безлимитный Premium Pro с аналитикой дохода.",
    keywords:
      "тарифы Digital Tutor, подписка для репетитора, CRM для репетиторов цена, Premium Pro аналитика уроков",
    imageAlt: "Тарифы Digital Tutor — Free, Premium и Premium Pro",
  },
  uk: {
    title: "Тарифи Digital Tutor — Free, Premium та Premium Pro",
    description:
      "Порівняйте тарифи Digital Tutor для репетиторів: Free до 3 учнів безкоштовно, Premium до 7 учнів і безлімітний Premium Pro з аналітикою доходу.",
    keywords:
      "тарифи Digital Tutor, підписка для репетитора, CRM для репетиторів ціна, Premium Pro аналітика уроків",
    imageAlt: "Тарифи Digital Tutor — Free, Premium та Premium Pro",
  },
  en: {
    title: "Digital Tutor Plans — Free, Premium & Premium Pro",
    description:
      "Compare Digital Tutor pricing tiers for private tutors: Free for up to 3 students, Premium for 7 students, and unlimited Premium Pro with analytics.",
    keywords:
      "Digital Tutor pricing, tutor app plans, student limit, Premium Pro tutoring analytics",
    imageAlt: "Digital Tutor pricing plans comparison",
  },
  zh: {
    title: "Digital Tutor 方案 — Free、Premium 与 Premium Pro",
    description:
      "对比 Digital Tutor 方案：Free 最多支持 3 名学生，Premium 支持 7 名学生，Premium Pro 提供无限学生与收入分析。",
    keywords: "Digital Tutor 价格, 导师工具方案, 无限学生管理, 收入分析",
    imageAlt: "Digital Tutor 方案对比",
  },
  fr: {
    title: "Tarifs Digital Tutor — Free, Premium et Premium Pro",
    description:
      "Comparez les offres Digital Tutor : Free jusqu'à 3 élèves, Premium jusqu'à 7 élèves et Premium Pro illimité avec analyses de revenus.",
    keywords: "tarifs Digital Tutor, abonnement professeur particulier, Premium Pro",
    imageAlt: "Comparatif des offres Digital Tutor",
  },
  es: {
    title: "Planes de Digital Tutor — Free, Premium y Premium Pro",
    description:
      "Compara los planes de Digital Tutor: Free hasta 3 alumnos, Premium hasta 7 alumnos y Premium Pro ilimitado con analíticas de ingresos.",
    keywords: "precios Digital Tutor, planes para profesores, Premium Pro",
    imageAlt: "Comparativa de planes de Digital Tutor",
  },
  de: {
    title: "Digital Tutor Tarife — Free, Premium & Premium Pro",
    description:
      "Vergleichen Sie Digital Tutor Tarife: Free für bis zu 3 Schüler, Premium bis 7 Schüler und unbegrenztes Premium Pro mit Einnahmenanalyse.",
    keywords: "Digital Tutor Preise, Tarife Nachhilfe App, Premium Pro Analyse",
    imageAlt: "Digital Tutor Tarifvergleich",
  },
};

export const LANDING_FAQ_COPY: Record<Language, { title: string; subtitle: string }> = {
  ru: {
    title: "Частые вопросы о Digital Tutor",
    subtitle:
      "Подробные ответы о расписании, длительности уроков, кабинете ученика, оплатах, отчётах и тарифах.",
  },
  uk: {
    title: "Часті запитання про Digital Tutor",
    subtitle:
      "Докладні відповіді про розклад, тривалість уроків, кабінет учня, оплати, звіти та тарифи.",
  },
  en: {
    title: "Frequently asked questions",
    subtitle:
      "Complete answers about scheduling, lesson duration, student portal links, payments, reports, and plans.",
  },
  zh: {
    title: "常见问题",
    subtitle: "涵盖排课、课时与冲突检测、学生门户、付款记录、导出报表与方案的全面解答。",
  },
  fr: {
    title: "Questions fréquentes",
    subtitle:
      "Réponses complètes sur le planning, la durée des cours, l'espace élève, les paiements, rapports et offres.",
  },
  es: {
    title: "Preguntas frecuentes",
    subtitle:
      "Respuestas completas sobre horarios, duración, portal del alumno, pagos, informes y planes.",
  },
  de: {
    title: "Häufig gestellte Fragen",
    subtitle:
      "Ausführliche Antworten zu Stundenplan, Unterrichtsdauer, Schülerportal, Zahlungen, Berichten und Tarifen.",
  },
};

export type InternalRouteKey =
  | "dashboard"
  | "students"
  | "finances"
  | "schedule"
  | "calendar"
  | "profile"
  | "settings"
  | "admin"
  | "u"
  | "auth"
  | "resetPassword"
  | "terms"
  | "privacy"
  | "refund";

export const ROUTE_SEO: Record<
  InternalRouteKey,
  Record<Language, { title: string; description: string }>
> = {
  dashboard: {
    ru: {
      title: "Кабинет репетитора — Digital Tutor",
      description: "Расписание на сегодня и статистика дохода репетитора.",
    },
    uk: {
      title: "Кабінет репетитора — Digital Tutor",
      description: "Розклад на сьогодні та статистика доходу репетитора.",
    },
    en: {
      title: "Tutor Dashboard — Digital Tutor",
      description: "Today's lessons and tutoring income overview.",
    },
    zh: {
      title: "教师工作台 — Digital Tutor",
      description: "今日课程安排与教学收入统计。",
    },
    fr: {
      title: "Tableau de bord — Digital Tutor",
      description: "Cours du jour et suivi des revenus du professeur.",
    },
    es: {
      title: "Panel del tutor — Digital Tutor",
      description: "Clases de hoy y resumen de ingresos.",
    },
    de: {
      title: "Tutor-Übersicht — Digital Tutor",
      description: "Heutige Stunden und Einnahmenübersicht.",
    },
  },
  students: {
    ru: {
      title: "Ученики и задания — Digital Tutor",
      description: "Карточки учеников, расписание и домашние задания.",
    },
    uk: {
      title: "Учні та завдання — Digital Tutor",
      description: "Картки учнів, розклад і домашні завдання.",
    },
    en: {
      title: "Students & Homework — Digital Tutor",
      description: "Student records, lesson rates, and homework status.",
    },
    zh: {
      title: "学生与作业 — Digital Tutor",
      description: "学生档案、课时费与作业进度管理。",
    },
    fr: {
      title: "Élèves et devoirs — Digital Tutor",
      description: "Fiches élèves, tarifs et suivi des devoirs.",
    },
    es: {
      title: "Alumnos y tareas — Digital Tutor",
      description: "Fichas de alumnos, tarifas y estado de tareas.",
    },
    de: {
      title: "Schüler & Aufgaben — Digital Tutor",
      description: "Schülerkarten, Stundensätze und Hausaufgaben.",
    },
  },
  finances: {
    ru: {
      title: "Финансы репетитора — Digital Tutor",
      description: "Оплаты учеников, долги и финансовые отчёты.",
    },
    uk: {
      title: "Фінанси репетитора — Digital Tutor",
      description: "Оплати учнів, борги й фінансові звіти.",
    },
    en: {
      title: "Finances — Digital Tutor",
      description: "Student payments, balances, and income reports.",
    },
    zh: {
      title: "财务管理 — Digital Tutor",
      description: "学生付款记录、欠款与财务报表。",
    },
    fr: {
      title: "Finances — Digital Tutor",
      description: "Paiements des élèves, soldes et rapports financiers.",
    },
    es: {
      title: "Finanzas — Digital Tutor",
      description: "Pagos de alumnos, saldos e informes financieros.",
    },
    de: {
      title: "Finanzen — Digital Tutor",
      description: "Schülerzahlungen, offene Beträge und Finanzberichte.",
    },
  },
  schedule: {
    ru: {
      title: "Расписание уроков — Digital Tutor",
      description: "Недельное и месячное расписание занятий.",
    },
    uk: {
      title: "Розклад занять — Digital Tutor",
      description: "Тижневий і місячний розклад занять.",
    },
    en: {
      title: "Lesson Schedule — Digital Tutor",
      description: "Weekly and monthly teaching schedule and workload.",
    },
    zh: {
      title: "课程表 — Digital Tutor",
      description: "按周与按月的教学安排与课时负载。",
    },
    fr: {
      title: "Emploi du temps — Digital Tutor",
      description: "Planning hebdomadaire et mensuel des cours.",
    },
    es: {
      title: "Horario de clases — Digital Tutor",
      description: "Agenda semanal y mensual de clases.",
    },
    de: {
      title: "Stundenplan — Digital Tutor",
      description: "Wöchentlicher und monatlicher Unterrichtsplan.",
    },
  },
  calendar: {
    ru: {
      title: "Календарь заметок — Digital Tutor",
      description: "Календарь занятий и заметок на каждый день.",
    },
    uk: {
      title: "Календар нотаток — Digital Tutor",
      description: "Календар занять і нотаток на кожен день.",
    },
    en: {
      title: "Calendar & Notes — Digital Tutor",
      description: "Yearly calendar with daily lesson notes and plans.",
    },
    zh: {
      title: "日历笔记 — Digital Tutor",
      description: "按天记录教学计划与课程备注。",
    },
    fr: {
      title: "Calendrier et notes — Digital Tutor",
      description: "Calendrier annuel avec notes de cours quotidiennes.",
    },
    es: {
      title: "Calendario y notas — Digital Tutor",
      description: "Calendario anual con notas diarias de clase.",
    },
    de: {
      title: "Kalender & Notizen — Digital Tutor",
      description: "Jahreskalender mit täglichen Unterrichtsnotizen.",
    },
  },
  profile: {
    ru: {
      title: "Профиль репетитора — Digital Tutor",
      description: "Личные данные, контакты и публичная страница.",
    },
    uk: {
      title: "Профіль репетитора — Digital Tutor",
      description: "Особисті дані, контакти й публічна сторінка.",
    },
    en: {
      title: "Tutor Profile — Digital Tutor",
      description: "Personal details, contacts, and public tutor page.",
    },
    zh: {
      title: "教师资料 — Digital Tutor",
      description: "个人信息、联系方式与公开名片页。",
    },
    fr: {
      title: "Profil du professeur — Digital Tutor",
      description: "Informations personnelles, contacts et page publique.",
    },
    es: {
      title: "Perfil del tutor — Digital Tutor",
      description: "Datos personales, contacto y página pública.",
    },
    de: {
      title: "Tutorprofil — Digital Tutor",
      description: "Persönliche Angaben, Kontakte und öffentliche Seite.",
    },
  },
  settings: {
    ru: {
      title: "Настройки — Digital Tutor",
      description: "Язык, тема, валюта, уведомления и управление аккаунтом.",
    },
    uk: {
      title: "Налаштування — Digital Tutor",
      description: "Мова, тема, валюта, сповіщення й керування акаунтом.",
    },
    en: {
      title: "Settings — Digital Tutor",
      description: "Language, theme, currency, alerts, and account controls.",
    },
    zh: {
      title: "设置 — Digital Tutor",
      description: "语言、主题、货币、通知与账号管理。",
    },
    fr: {
      title: "Paramètres — Digital Tutor",
      description: "Langue, thème, devise, notifications et gestion du compte.",
    },
    es: {
      title: "Configuración — Digital Tutor",
      description: "Idioma, tema, moneda, avisos y gestión de cuenta.",
    },
    de: {
      title: "Einstellungen — Digital Tutor",
      description: "Sprache, Design, Währung, Hinweise und Kontoverwaltung.",
    },
  },
  admin: {
    ru: {
      title: "Админ-панель — Digital Tutor",
      description: "Управление пользователями, тарифами и блокировками.",
    },
    uk: {
      title: "Адмін-панель — Digital Tutor",
      description: "Керування користувачами, тарифами та блокуваннями.",
    },
    en: {
      title: "Admin Panel — Digital Tutor",
      description: "User directory, subscription grants, and moderation.",
    },
    zh: {
      title: "管理后台 — Digital Tutor",
      description: "用户目录、订阅授权与账号审核管理。",
    },
    fr: {
      title: "Administration — Digital Tutor",
      description: "Gestion des utilisateurs, forfaits et modération.",
    },
    es: {
      title: "Panel de administración — Digital Tutor",
      description: "Gestión de usuarios, planes y moderación.",
    },
    de: {
      title: "Admin-Bereich — Digital Tutor",
      description: "Nutzerverwaltung, Tarifvergabe und Moderation.",
    },
  },
  u: {
    ru: {
      title: "Публичный профиль репетитора — Digital Tutor",
      description: "Открытая карточка репетитора: предмет, опыт и контакты.",
    },
    uk: {
      title: "Публічний профіль репетитора — Digital Tutor",
      description: "Відкрита картка репетитора: предмет, досвід і контакти.",
    },
    en: {
      title: "Tutor Public Profile — Digital Tutor",
      description: "Public tutor card with subject, experience, and contact links.",
    },
    zh: {
      title: "教师公开主页 — Digital Tutor",
      description: "教师公开名片：科目、教学经验与联系方式。",
    },
    fr: {
      title: "Profil public du professeur — Digital Tutor",
      description: "Fiche publique du professeur : matière, expérience et contact.",
    },
    es: {
      title: "Perfil público del tutor — Digital Tutor",
      description: "Ficha pública del tutor: materia, experiencia y contacto.",
    },
    de: {
      title: "Öffentliches Tutorprofil — Digital Tutor",
      description: "Öffentliches Profil mit Fach, Erfahrung und Kontakt.",
    },
  },
  s: {
    ru: {
      title: "Кабинет ученика — Digital Tutor",
      description: "Ближайшие уроки, домашнее задание и состояние оплаты.",
    },
    uk: {
      title: "Кабінет учня — Digital Tutor",
      description: "Найближчі уроки, домашнє завдання та стан оплати.",
    },
    en: {
      title: "Student & Parent Portal — Digital Tutor",
      description: "Upcoming lessons, current homework, and payment balance.",
    },
    zh: {
      title: "学生与家长主页 — Digital Tutor",
      description: "近期课程安排、当前作业与付款余额。",
    },
    fr: {
      title: "Espace élève & parent — Digital Tutor",
      description: "Prochains cours, devoirs actuels et suivi des paiements.",
    },
    es: {
      title: "Portal del alumno y familia — Digital Tutor",
      description: "Próximas clases, tareas actuales y estado de pagos.",
    },
    de: {
      title: "Schüler- & Elternportal — Digital Tutor",
      description: "Kommende Stunden, aktuelle Hausaufgaben und Zahlungsstatus.",
    },
  },
  auth: {
    ru: {
      title: "Вход и регистрация — Digital Tutor",
      description: "Войдите в кабинет репетитора или создайте аккаунт.",
    },
    uk: {
      title: "Вхід і реєстрація — Digital Tutor",
      description: "Увійдіть у кабінет репетитора або створіть акаунт.",
    },
    en: {
      title: "Sign in — Digital Tutor",
      description: "Sign in to your tutor workspace or create an account.",
    },
    zh: {
      title: "登录与注册 — Digital Tutor",
      description: "登录您的教师工作台或创建新账号。",
    },
    fr: {
      title: "Connexion — Digital Tutor",
      description: "Connectez-vous à votre espace professeur ou créez un compte.",
    },
    es: {
      title: "Iniciar sesión — Digital Tutor",
      description: "Accede a tu espacio de tutor o crea una cuenta.",
    },
    de: {
      title: "Anmelden — Digital Tutor",
      description: "Melden Sie sich im Tutor-Arbeitsbereich an oder registrieren Sie sich.",
    },
  },
  resetPassword: {
    ru: {
      title: "Восстановление пароля — Digital Tutor",
      description: "Смена пароля аккаунта Digital Tutor.",
    },
    uk: {
      title: "Відновлення пароля — Digital Tutor",
      description: "Зміна пароля акаунта Digital Tutor.",
    },
    en: {
      title: "Reset Password — Digital Tutor",
      description: "Set a new password for your Digital Tutor account.",
    },
    zh: {
      title: "重置密码 — Digital Tutor",
      description: "为您的 Digital Tutor 账号设置新密码。",
    },
    fr: {
      title: "Réinitialiser le mot de passe — Digital Tutor",
      description: "Définissez un nouveau mot de passe pour votre compte.",
    },
    es: {
      title: "Restablecer contraseña — Digital Tutor",
      description: "Establece una nueva contraseña para tu cuenta.",
    },
    de: {
      title: "Passwort zurücksetzen — Digital Tutor",
      description: "Neues Passwort für Ihr Digital Tutor-Konto festlegen.",
    },
  },
  terms: {
    ru: {
      title: "Условия использования — Digital Tutor",
      description: "Правила использования сервиса Digital Tutor и подписок.",
    },
    uk: {
      title: "Умови використання — Digital Tutor",
      description: "Правила користування сервісом Digital Tutor і підписками.",
    },
    en: {
      title: "Terms of Use — Digital Tutor",
      description: "Terms of service and subscription rules for Digital Tutor.",
    },
    zh: {
      title: "使用条款 — Digital Tutor",
      description: "Digital Tutor 服务条款与订阅规则。",
    },
    fr: {
      title: "Conditions d'utilisation — Digital Tutor",
      description: "Conditions générales d'utilisation et d'abonnement.",
    },
    es: {
      title: "Términos de uso — Digital Tutor",
      description: "Condiciones de servicio y suscripción de Digital Tutor.",
    },
    de: {
      title: "Nutzungsbedingungen — Digital Tutor",
      description: "Nutzungsbedingungen und Abonnementregeln für Digital Tutor.",
    },
  },
  privacy: {
    ru: {
      title: "Политика конфиденциальности — Digital Tutor",
      description: "Как Digital Tutor хранит, защищает и удаляет данные.",
    },
    uk: {
      title: "Політика конфіденційності — Digital Tutor",
      description: "Як Digital Tutor зберігає, захищає та видаляє дані.",
    },
    en: {
      title: "Privacy Policy — Digital Tutor",
      description: "How Digital Tutor handles, protects, and deletes account data.",
    },
    zh: {
      title: "隐私政策 — Digital Tutor",
      description: "Digital Tutor 如何处理、保护和删除账号数据。",
    },
    fr: {
      title: "Politique de confidentialité — Digital Tutor",
      description: "Comment Digital Tutor traite, protège et supprime vos données.",
    },
    es: {
      title: "Política de privacidad — Digital Tutor",
      description: "Cómo Digital Tutor protege y elimina los datos de tu cuenta.",
    },
    de: {
      title: "Datenschutzerklärung — Digital Tutor",
      description: "Wie Digital Tutor Kontodaten schützt und löscht.",
    },
  },
  refund: {
    ru: {
      title: "Возврат и отмена подписки — Digital Tutor",
      description: "Условия отмены подписки и возврата платежей в Digital Tutor.",
    },
    uk: {
      title: "Повернення та скасування — Digital Tutor",
      description: "Умови скасування підписки та повернення коштів.",
    },
    en: {
      title: "Refund & Cancellation Policy — Digital Tutor",
      description: "Subscription cancellation and 14-day refund policy.",
    },
    zh: {
      title: "退款与取消政策 — Digital Tutor",
      description: "Digital Tutor 订阅取消与 14 天退款说明。",
    },
    fr: {
      title: "Remboursement et annulation — Digital Tutor",
      description: "Règles d'annulation d'abonnement et de remboursement.",
    },
    es: {
      title: "Reembolsos y cancelación — Digital Tutor",
      description: "Política de cancelación de suscripción y reembolsos.",
    },
    de: {
      title: "Rückerstattung & Kündigung — Digital Tutor",
      description: "Bedingungen für Abo-Kündigung und 14-Tage-Rückerstattung.",
    },
  },
};

export function resolveSiteOrigin(options?: {
  env?: Record<string, string | undefined>;
  requestUrl?: string;
  headers?: { get(name: string): string | null };
}): string {
  const env = options?.env ?? (typeof process !== "undefined" ? process.env : {});
  const configured = env.APP_URL || env.SITE_URL;
  if (configured && /^https?:\/\//i.test(configured.trim())) {
    return configured.trim().replace(/\/+$/, "");
  }

  const vercelHost = env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL;
  if (vercelHost && vercelHost.trim()) {
    const clean = vercelHost
      .trim()
      .replace(/^https?:\/\//i, "")
      .replace(/\/+$/, "");
    return `https://${clean}`;
  }

  const forwardedHost = options?.headers?.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = forwardedHost || options?.headers?.get("host")?.split(",")[0]?.trim();
  if (hostHeader) {
    const forwardedProto = options?.headers?.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const proto = forwardedProto || (hostHeader.startsWith("localhost") ? "http" : "https");
    return `${proto}://${hostHeader}`;
  }

  if (options?.requestUrl) {
    try {
      return new URL(options.requestUrl).origin;
    } catch {
      /* ignore malformed requestUrl */
    }
  }

  return "";
}

export function resolveAbsoluteUrl(pathOrUrl: string, origin?: string): string {
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return origin ?? "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (!origin) return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  const cleanOrigin = origin.replace(/\/+$/, "");
  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${cleanOrigin}${cleanPath}`;
}

export function buildCanonicalUrl(pathname: string, origin?: string): string {
  const raw = pathname.trim() || "/";
  const normalizedPath = raw === "/" ? "/" : `/${raw.replace(/^\/+|\/+$/g, "")}`;
  if (!origin) return normalizedPath;
  return `${origin.replace(/\/+$/, "")}${normalizedPath}`;
}

export function buildWebApplicationJsonLd(input: {
  name?: string;
  description: string;
  url?: string;
  inLanguage?: string;
  image?: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: input.name ?? SITE_NAME,
    applicationCategory: "EducationalApplication",
    operatingSystem: "All",
    description: input.description,
    ...(input.url ? { url: input.url } : {}),
    ...(input.inLanguage ? { inLanguage: input.inLanguage } : {}),
    ...(input.image ? { image: input.image } : {}),
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "UAH",
    },
  };
}

export function buildLandingStructuredData(input: {
  language: Language;
  description: string;
  origin?: string;
  plans: Plan[];
  faqGroups: FaqGroup[];
}): Record<string, unknown> {
  const canonical = buildCanonicalUrl("/", input.origin);
  const image = resolveAbsoluteUrl(DEFAULT_OG_IMAGE, input.origin);
  const inLanguage = HTML_LANG_BY_LANGUAGE[input.language];
  const websiteId = `${canonical}#website`;
  const orgId = `${canonical}#organization`;
  const appId = `${canonical}#software`;

  const faqEntities = input.faqGroups.flatMap((group) =>
    group.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": orgId,
        name: SITE_NAME,
        url: canonical,
        logo: image,
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: SITE_NAME,
        url: canonical,
        inLanguage,
        description: input.description,
        publisher: { "@id": orgId },
      },
      {
        "@type": "SoftwareApplication",
        "@id": appId,
        name: SITE_NAME,
        url: canonical,
        image,
        inLanguage,
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "EducationalApplication",
        operatingSystem: "Web, iOS, Android",
        description: input.description,
        publisher: { "@id": orgId },
        offers: input.plans.map((plan) => ({
          "@type": "Offer",
          name: plan.name,
          description: plan.tagline,
          price: String(plan.month),
          priceCurrency: "UAH",
          availability: "https://schema.org/InStock",
        })),
      },
      ...(faqEntities.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: faqEntities,
            },
          ]
        : []),
    ],
  };
}

export function buildPremiumStructuredData(input: {
  language: Language;
  title: string;
  description: string;
  origin?: string;
  plans: Plan[];
}): Record<string, unknown> {
  const canonical = buildCanonicalUrl("/premium", input.origin);
  const inLanguage = HTML_LANG_BY_LANGUAGE[input.language];

  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: input.title,
    description: input.description,
    url: canonical,
    inLanguage,
    mainEntity: {
      "@type": "OfferCatalog",
      name: `${SITE_NAME} Plans`,
      itemListElement: input.plans.map((plan, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Offer",
          name: plan.name,
          description: plan.tagline,
          price: String(plan.month),
          priceCurrency: "UAH",
          url: canonical,
        },
      })),
    },
  };
}

export function buildTutorProfileJsonLd(input: {
  name: string;
  subject?: string | null;
  description: string;
  url?: string;
  image?: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: input.name,
      ...(input.subject ? { knowsAbout: input.subject } : {}),
      description: input.description,
      ...(input.image ? { image: input.image } : {}),
    },
    ...(input.url ? { url: input.url } : {}),
  };
}

export interface ResolvedSeoMetadata {
  title?: string;
  description?: string;
  keywords?: string;
  siteName: string;
  type: "website" | "article" | "profile";
  canonicalUrl?: string;
  imageUrl?: string;
  imageAlt?: string;
  locale?: string;
  alternateLocales?: string[];
  htmlLang?: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | Record<string, unknown>[] | null;
}

function upsertMeta(doc: Document, attr: "name" | "property", key: string, content: string): void {
  const selector = `meta[${attr}="${key}"]`;
  let el = doc.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = doc.createElement("meta");
    el.setAttribute(attr, key);
    doc.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function removeMeta(doc: Document, attr: "name" | "property", key: string): void {
  const el = doc.head.querySelector(`meta[${attr}="${key}"]`);
  if (el && el.parentNode) {
    el.parentNode.removeChild(el);
  }
}

function upsertLink(doc: Document, rel: string, href: string): void {
  const selector = `link[rel="${rel}"]`;
  let el = doc.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = doc.createElement("link");
    el.setAttribute("rel", rel);
    doc.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

function upsertJsonLd(
  doc: Document,
  data: Record<string, unknown> | Record<string, unknown>[] | null | undefined,
): void {
  const selector = 'script[type="application/ld+json"][data-seo-jsonld="true"]';
  const existing = doc.head.querySelector(selector);
  if (!data) {
    if (existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
    }
    return;
  }
  const script = (existing as HTMLScriptElement | null) ?? doc.createElement("script");
  if (!existing) {
    script.setAttribute("type", "application/ld+json");
    script.setAttribute("data-seo-jsonld", "true");
    doc.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

export function applySeoToDocument(doc: Document, metadata: ResolvedSeoMetadata): void {
  if (metadata.htmlLang && doc.documentElement) {
    doc.documentElement.lang = metadata.htmlLang;
  }

  if (metadata.title) {
    doc.title = metadata.title;
    upsertMeta(doc, "property", "og:title", metadata.title);
    upsertMeta(doc, "name", "twitter:title", metadata.title);
  }

  if (metadata.description) {
    upsertMeta(doc, "name", "description", metadata.description);
    upsertMeta(doc, "property", "og:description", metadata.description);
    upsertMeta(doc, "name", "twitter:description", metadata.description);
  }

  if (metadata.keywords) {
    upsertMeta(doc, "name", "keywords", metadata.keywords);
  }

  upsertMeta(doc, "property", "og:type", metadata.type);
  upsertMeta(doc, "property", "og:site_name", metadata.siteName);
  upsertMeta(doc, "name", "twitter:card", "summary_large_image");

  if (metadata.locale) {
    upsertMeta(doc, "property", "og:locale", metadata.locale);
  }

  if (metadata.canonicalUrl) {
    upsertMeta(doc, "property", "og:url", metadata.canonicalUrl);
    upsertLink(doc, "canonical", metadata.canonicalUrl);
  }

  if (metadata.imageUrl) {
    upsertMeta(doc, "property", "og:image", metadata.imageUrl);
    upsertMeta(doc, "property", "og:image:width", DEFAULT_OG_IMAGE_WIDTH);
    upsertMeta(doc, "property", "og:image:height", DEFAULT_OG_IMAGE_HEIGHT);
    upsertMeta(doc, "name", "twitter:image", metadata.imageUrl);
    if (metadata.imageAlt) {
      upsertMeta(doc, "property", "og:image:alt", metadata.imageAlt);
      upsertMeta(doc, "name", "twitter:image:alt", metadata.imageAlt);
    }
  }

  if (metadata.noIndex === true) {
    upsertMeta(doc, "name", "robots", "noindex, nofollow");
  } else if (metadata.noIndex === false) {
    upsertMeta(
      doc,
      "name",
      "robots",
      "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1",
    );
  }

  if (metadata.structuredData !== undefined) {
    upsertJsonLd(doc, metadata.structuredData);
  }
}
