import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Theme = "dark" | "light";
export type Language = "ru" | "uk" | "en";
/** Цветовые схемы фона/акцента */
export type Palette = "indigo" | "crimson" | "emerald" | "ocean" | "mono";

export const PALETTES: { id: Palette; key: string; colors: [string, string] }[] = [
  { id: "indigo", key: "palette_indigo", colors: ["#0a0a1a", "#4f46e5"] },
  { id: "crimson", key: "palette_crimson", colors: ["#120708", "#e11d48"] },
  { id: "emerald", key: "palette_emerald", colors: ["#04140f", "#10b981"] },
  { id: "ocean", key: "palette_ocean", colors: ["#04121c", "#0ea5e9"] },
  { id: "mono", key: "palette_mono", colors: ["#0c0c0c", "#a1a1aa"] },
];

/** Вид навигации */
export type NavStyle = "bottom" | "sidebar" | "top";
/** Расположение карточек статистики */
export type CardLayout = "grid" | "list" | "compact";

export type Settings = {
  theme: Theme;
  palette: Palette;
  language: Language;
  currency: "UAH" | "USD" | "EUR";
  compact: boolean;
  weekStart: "mon" | "sun";
  /** За сколько минут напоминать об уроке (0 — выключено) */
  lessonReminderMin: number;
  /** Напоминание об оплате раз в месяц */
  paymentReminders: boolean;
  /** День месяца для напоминания об оплате */
  paymentDay: number;
  /** Вид меню навигации */
  navStyle: NavStyle;
  /** Расположение блоков статистики */
  cardLayout: CardLayout;
  /** Автоотметка уроков как проведённых после времени урока */
  autoDone: boolean;
};

const DEFAULTS: Settings = {
  theme: "dark",
  palette: "indigo",
  language: "ru",
  currency: "UAH",
  compact: false,
  weekStart: "mon",
  lessonReminderMin: 30,
  paymentReminders: true,
  paymentDay: 1,
  navStyle: "bottom",
  cardLayout: "grid",
  autoDone: false,
};


const STORAGE_KEY = "tutorflow.settings";

type Dict = Record<string, string>;

const strings: Record<Language, Dict> = {
  ru: {
    nav_dashboard: "Кабинет",
    nav_students: "Ученики",
    nav_premium: "Премиум",
    nav_calendar: "Календарь",
    nav_settings: "Настройки",
    calendar_title: "Календарь",
    calendar_sub: "Заметки на любой день года",
    calendar_placeholder: "Заметка на этот день…",
    calendar_recent: "Ваши заметки",
    calendar_empty: "Заметок пока нет",
    chart_income: "Доход",
    chart_attendance: "Посещаемость",
    chart_week: "Неделя",
    chart_month: "Месяц",
    analytics_title: "Аналитика Premium Pro",
    analytics_locked: "Аналитика доходов и посещаемости доступна в Premium Pro",
    analytics_cta: "Попробовать Premium Pro",
    students_stats: "Ученики",
    students_new: "Новые",
    students_regular: "Постоянные",
    sub_current: "Ваш план",
    sub_active_until: "Активен до",
    sub_cancel: "Отменить подписку",
    sub_demo: "Демо-режим: оплата не списывается",
    sub_activated: "План активирован",
    plan_free: "Бесплатный план",
    dashboard_title: "Сегодня",
    dashboard_sub: "3 урока запланировано · 2 проведено",
    stat_today: "Сегодня",
    stat_week: "За неделю",
    stat_month: "За месяц",
    lessons_title: "Сегодняшние уроки",
    homework_title: "Домашние задания",
    students_title: "Ученики",
    students_sub: "Карточки учеников и их домашние задания",
    level: "Уровень",
    done: "Проведён",
    mark: "Отметить",
    add_student: "+ Добавить ученика",
    edit: "Редактировать",
    save: "Сохранить",
    cancel: "Отмена",
    delete: "Удалить",
    f_name: "Имя",
    f_age: "Возраст",
    f_level: "Уровень",
    f_price: "Цена урока",
    f_time: "Время урока",
    f_note: "Заметка",
    f_homework: "Домашнее задание",
    submitted: "Сдано",
    pending: "Ожидает",
    per_lesson: "за урок",
    years: "лет",
    premium_title: "TutorFlow Premium",
    premium_sub: "Без лимитов на учеников, аналитика дохода и напоминания ученикам.",
    premium_buy: "Оформить Премиум",
    premium_month: "в месяц",
    premium_year: "в год",
    premium_save: "2 месяца бесплатно",
    premium_faq: "Отмена в любой момент, доступ сохраняется до конца оплаченного периода.",
    settings_title: "Настройки",
    settings_sub: "Внешний вид, язык и параметры работы",
    settings_appearance: "Внешний вид",
    settings_theme: "Тема",
    theme_dark: "Тёмная",
    theme_light: "Светлая",
    settings_compact: "Компактный режим",
    settings_compact_hint: "Меньше отступов в списках",
    settings_language: "Язык",
    settings_general: "Общие",
    settings_currency: "Валюта",
    settings_week: "Начало недели",
    week_mon: "Понедельник",
    week_sun: "Воскресенье",
    settings_notifications: "Уведомления об уроках",
    settings_notifications_hint: "Напоминание за 30 минут до урока",
    settings_saved: "Настройки сохраняются автоматически",
    settings_reset: "Сбросить настройки",
  },
  uk: {
    nav_dashboard: "Кабінет",
    nav_students: "Учні",
    nav_premium: "Преміум",
    nav_calendar: "Календар",
    nav_settings: "Налаштування",
    calendar_title: "Календар",
    calendar_sub: "Нотатки на будь-який день року",
    calendar_placeholder: "Нотатка на цей день…",
    calendar_recent: "Ваші нотатки",
    calendar_empty: "Нотаток поки немає",
    chart_income: "Дохід",
    chart_attendance: "Відвідуваність",
    chart_week: "Тиждень",
    chart_month: "Місяць",
    analytics_title: "Аналітика Premium Pro",
    analytics_locked: "Аналітика доходів і відвідуваності доступна в Premium Pro",
    analytics_cta: "Спробувати Premium Pro",
    students_stats: "Учні",
    students_new: "Нові",
    students_regular: "Постійні",
    sub_current: "Ваш план",
    sub_active_until: "Активний до",
    sub_cancel: "Скасувати підписку",
    sub_demo: "Демо-режим: оплата не списується",
    sub_activated: "План активовано",
    plan_free: "Безкоштовний план",
    dashboard_title: "Сьогодні",
    dashboard_sub: "3 уроки заплановано · 2 проведено",
    stat_today: "Сьогодні",
    stat_week: "За тиждень",
    stat_month: "За місяць",
    lessons_title: "Сьогоднішні уроки",
    homework_title: "Домашні завдання",
    students_title: "Учні",
    students_sub: "Картки учнів та їхні домашні завдання",
    level: "Рівень",
    done: "Проведено",
    mark: "Відмітити",
    add_student: "+ Додати учня",
    edit: "Редагувати",
    save: "Зберегти",
    cancel: "Скасувати",
    delete: "Видалити",
    f_name: "Ім'я",
    f_age: "Вік",
    f_level: "Рівень",
    f_price: "Ціна уроку",
    f_time: "Час уроку",
    f_note: "Нотатка",
    f_homework: "Домашнє завдання",
    submitted: "Здано",
    pending: "Очікує",
    per_lesson: "за урок",
    years: "років",
    premium_title: "TutorFlow Premium",
    premium_sub: "Без лімітів на учнів, аналітика доходу та нагадування учням.",
    premium_buy: "Оформити Преміум",
    premium_month: "на місяць",
    premium_year: "на рік",
    premium_save: "2 місяці безкоштовно",
    premium_faq: "Скасування будь-коли, доступ зберігається до кінця оплаченого періоду.",
    settings_title: "Налаштування",
    settings_sub: "Вигляд, мова та параметри роботи",
    settings_appearance: "Вигляд",
    settings_theme: "Тема",
    theme_dark: "Темна",
    theme_light: "Світла",
    settings_compact: "Компактний режим",
    settings_compact_hint: "Менші відступи у списках",
    settings_language: "Мова",
    settings_general: "Загальні",
    settings_currency: "Валюта",
    settings_week: "Початок тижня",
    week_mon: "Понеділок",
    week_sun: "Неділя",
    settings_notifications: "Сповіщення про уроки",
    settings_notifications_hint: "Нагадування за 30 хвилин до уроку",
    settings_saved: "Налаштування зберігаються автоматично",
    settings_reset: "Скинути налаштування",
  },
  en: {
    nav_dashboard: "Dashboard",
    nav_students: "Students",
    nav_premium: "Premium",
    nav_calendar: "Calendar",
    nav_settings: "Settings",
    calendar_title: "Calendar",
    calendar_sub: "Notes for any day of the year",
    calendar_placeholder: "Note for this day…",
    calendar_recent: "Your notes",
    calendar_empty: "No notes yet",
    chart_income: "Income",
    chart_attendance: "Attendance",
    chart_week: "Week",
    chart_month: "Month",
    analytics_title: "Premium Pro analytics",
    analytics_locked: "Income and attendance analytics are available on Premium Pro",
    analytics_cta: "Try Premium Pro",
    students_stats: "Students",
    students_new: "New",
    students_regular: "Returning",
    sub_current: "Your plan",
    sub_active_until: "Active until",
    sub_cancel: "Cancel subscription",
    sub_demo: "Demo mode: no real charge",
    sub_activated: "Plan activated",
    plan_free: "Free plan",
    dashboard_title: "Today",
    dashboard_sub: "3 lessons scheduled · 2 completed",
    stat_today: "Today",
    stat_week: "This week",
    stat_month: "This month",
    lessons_title: "Today's lessons",
    homework_title: "Homework",
    students_title: "Students",
    students_sub: "Student cards and their homework",
    level: "Level",
    done: "Completed",
    mark: "Mark done",
    add_student: "+ Add student",
    edit: "Edit",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    f_name: "Name",
    f_age: "Age",
    f_level: "Level",
    f_price: "Lesson price",
    f_time: "Lesson time",
    f_note: "Note",
    f_homework: "Homework",
    submitted: "Submitted",
    pending: "Pending",
    per_lesson: "per lesson",
    years: "y.o.",
    premium_title: "TutorFlow Premium",
    premium_sub: "Unlimited students, income analytics and student reminders.",
    premium_buy: "Get Premium",
    premium_month: "per month",
    premium_year: "per year",
    premium_save: "2 months free",
    premium_faq: "Cancel anytime, access stays until the end of the paid period.",
    settings_title: "Settings",
    settings_sub: "Appearance, language and preferences",
    settings_appearance: "Appearance",
    settings_theme: "Theme",
    theme_dark: "Dark",
    theme_light: "Light",
    settings_compact: "Compact mode",
    settings_compact_hint: "Tighter spacing in lists",
    settings_language: "Language",
    settings_general: "General",
    settings_currency: "Currency",
    settings_week: "Week starts on",
    week_mon: "Monday",
    week_sun: "Sunday",
    settings_notifications: "Lesson notifications",
    settings_notifications_hint: "Reminder 30 minutes before a lesson",
    settings_saved: "Settings are saved automatically",
    settings_reset: "Reset settings",
  },
};

/** Дополнительные строки (уведомления и аналитика) */
const extraStrings: Record<Language, Dict> = {
  ru: {
    notif_section: "Уведомления",
    notif_pro: "Доступно в Premium Pro",
    notif_lesson_time: "Напоминать об уроке",
    notif_lesson_time_hint: "За сколько минут до начала",
    notif_off: "Выкл",
    notif_payment: "Напоминание об оплате",
    notif_payment_hint: "Раз в месяц в выбранный день",
    notif_payment_day: "День напоминания",
    notif_permission: "Разрешить уведомления браузера",
    notif_permission_on: "Уведомления разрешены",
    notif_test: "Проверить уведомление",
    notif_lesson_title: "Скоро урок",
    notif_lesson_body: "начнётся через {min} мин",
    notif_payment_title: "Напоминание об оплате",
    notif_payment_body: "Пора выставить счета ученикам за занятия.",
    an_total: "Всего за период",
    an_avg: "В среднем",
    an_best: "Лучший день",
    an_hint: "Нажмите на столбик, чтобы увидеть уроки этого дня",
    an_detail: "Уроки",
    an_attended: "Был",
    an_missed: "Пропуск",
    an_lessons: "уроков",
    an_sum: "Итого",
    an_close: "Закрыть",
  },
  uk: {
    notif_section: "Сповіщення",
    notif_pro: "Доступно у Premium Pro",
    notif_lesson_time: "Нагадувати про урок",
    notif_lesson_time_hint: "За скільки хвилин до початку",
    notif_off: "Вимк",
    notif_payment: "Нагадування про оплату",
    notif_payment_hint: "Раз на місяць у вибраний день",
    notif_payment_day: "День нагадування",
    notif_permission: "Дозволити сповіщення браузера",
    notif_permission_on: "Сповіщення дозволені",
    notif_test: "Перевірити сповіщення",
    notif_lesson_title: "Скоро урок",
    notif_lesson_body: "почнеться через {min} хв",
    notif_payment_title: "Нагадування про оплату",
    notif_payment_body: "Час виставити рахунки учням за заняття.",
    an_total: "Усього за період",
    an_avg: "У середньому",
    an_best: "Найкращий день",
    an_hint: "Натисніть на стовпчик, щоб побачити уроки цього дня",
    an_detail: "Уроки",
    an_attended: "Був",
    an_missed: "Пропуск",
    an_lessons: "уроків",
    an_sum: "Разом",
    an_close: "Закрити",
  },
  en: {
    notif_section: "Notifications",
    notif_pro: "Available on Premium Pro",
    notif_lesson_time: "Lesson reminder",
    notif_lesson_time_hint: "How long before the lesson",
    notif_off: "Off",
    notif_payment: "Payment reminder",
    notif_payment_hint: "Once a month on the chosen day",
    notif_payment_day: "Reminder day",
    notif_permission: "Allow browser notifications",
    notif_permission_on: "Notifications allowed",
    notif_test: "Send a test notification",
    notif_lesson_title: "Lesson soon",
    notif_lesson_body: "starts in {min} min",
    notif_payment_title: "Payment reminder",
    notif_payment_body: "Time to invoice your students.",
    an_total: "Total for period",
    an_avg: "Average",
    an_best: "Best day",
    an_hint: "Tap a bar to see that day's lessons",
    an_detail: "Lessons",
    an_attended: "Attended",
    an_missed: "Missed",
    an_lessons: "lessons",
    an_sum: "Total",
    an_close: "Close",
  },
};

/** Строки: палитры, расписание, долг */
const moreStrings: Record<Language, Dict> = {
  ru: {
    nav_schedule: "Расписание",
    settings_palette: "Цветовая схема",
    settings_palette_hint: "Фон и акцент интерфейса",
    palette_indigo: "Индиго",
    palette_crimson: "Чёрно-красная",
    palette_emerald: "Изумруд",
    palette_ocean: "Океан",
    palette_mono: "Графит",
    f_weekday: "День урока",
    f_paid: "Оплачено",
    f_debt: "Долг",
    weekday_none: "Не задан",
    wd_1: "Понедельник",
    wd_2: "Вторник",
    wd_3: "Среда",
    wd_4: "Четверг",
    wd_5: "Пятница",
    wd_6: "Суббота",
    wd_0: "Воскресенье",
    wd_s1: "Пн",
    wd_s2: "Вт",
    wd_s3: "Ср",
    wd_s4: "Чт",
    wd_s5: "Пт",
    wd_s6: "Сб",
    wd_s0: "Вс",
    schedule_title: "Расписание",
    schedule_sub: "Уроки по дням недели на месяц вперёд",
    schedule_lessons: "уроков",
    schedule_empty: "В этот день уроков нет",
    schedule_total: "Всего за день",
    schedule_debt_total: "Общий долг учеников",
    f_weekdays: "Дни урока",
    weekdays_hint: "Можно выбрать несколько дней",
    range_week: "Неделя",
    range_month: "Месяц",
    range_quarter: "Квартал",
    schedule_period_total: "Всего за период",

  },
  uk: {
    nav_schedule: "Розклад",
    settings_palette: "Кольорова схема",
    settings_palette_hint: "Фон та акцент інтерфейсу",
    palette_indigo: "Індиго",
    palette_crimson: "Чорно-червона",
    palette_emerald: "Смарагд",
    palette_ocean: "Океан",
    palette_mono: "Графіт",
    f_weekday: "День уроку",
    f_paid: "Сплачено",
    f_debt: "Борг",
    weekday_none: "Не задано",
    wd_1: "Понеділок",
    wd_2: "Вівторок",
    wd_3: "Середа",
    wd_4: "Четвер",
    wd_5: "П'ятниця",
    wd_6: "Субота",
    wd_0: "Неділя",
    wd_s1: "Пн",
    wd_s2: "Вт",
    wd_s3: "Ср",
    wd_s4: "Чт",
    wd_s5: "Пт",
    wd_s6: "Сб",
    wd_s0: "Нд",
    schedule_title: "Розклад",
    schedule_sub: "Уроки за днями тижня на місяць уперед",
    schedule_lessons: "уроків",
    schedule_empty: "Цього дня уроків немає",
    schedule_total: "Разом за день",
    schedule_debt_total: "Загальний борг учнів",
    f_weekdays: "Дні уроку",
    weekdays_hint: "Можна обрати кілька днів",
    range_week: "Тиждень",
    range_month: "Місяць",
    range_quarter: "Квартал",
    schedule_period_total: "Разом за період",

  },
  en: {
    nav_schedule: "Schedule",
    settings_palette: "Color scheme",
    settings_palette_hint: "Interface background and accent",
    palette_indigo: "Indigo",
    palette_crimson: "Black & red",
    palette_emerald: "Emerald",
    palette_ocean: "Ocean",
    palette_mono: "Graphite",
    f_weekday: "Lesson day",
    f_paid: "Paid",
    f_debt: "Debt",
    weekday_none: "Not set",
    wd_1: "Monday",
    wd_2: "Tuesday",
    wd_3: "Wednesday",
    wd_4: "Thursday",
    wd_5: "Friday",
    wd_6: "Saturday",
    wd_0: "Sunday",
    wd_s1: "Mon",
    wd_s2: "Tue",
    wd_s3: "Wed",
    wd_s4: "Thu",
    wd_s5: "Fri",
    wd_s6: "Sat",
    wd_s0: "Sun",
    schedule_title: "Schedule",
    schedule_sub: "Lessons by weekday for the month ahead",
    schedule_lessons: "lessons",
    schedule_empty: "No lessons on this day",
    schedule_total: "Day total",
    schedule_debt_total: "Total student debt",
    f_weekdays: "Lesson days",
    weekdays_hint: "You can pick several days",
    range_week: "Week",
    range_month: "Month",
    range_quarter: "Quarter",
    schedule_period_total: "Period total",

  },
};

/** Строки: профиль, вид меню, материалы, FAQ */
const uiStrings: Record<Language, Dict> = {
  ru: {
    nav_profile: "Профиль",
    profile_title: "Профиль",
    profile_sub: "Аватар, никнейм и контактные данные",
    p_avatar: "Аватар",
    p_upload: "Загрузить фото",
    p_remove: "Удалить фото",
    p_nickname: "Никнейм",
    p_fullname: "Имя и фамилия",
    p_age: "Возраст",
    p_city: "Город",
    p_email: "Email",
    p_phone: "Телефон",
    p_bio: "О себе",
    profile_saved: "Изменения сохраняются автоматически",
    settings_nav: "Вид меню",
    settings_nav_hint: "Как переключать страницы",
    navstyle_bottom: "Панель снизу",
    navstyle_sidebar: "Меню слева",
    navstyle_top: "Меню справа сверху",
    settings_cards: "Расположение блоков",
    settings_cards_hint: "Как показывать карточки статистики",
    cards_grid: "В ряд",
    cards_list: "Столбиком",
    cards_compact: "Компактно",
    auto_done: "Автоотметка уроков",
    auto_done_hint: "Отмечать урок проведённым после его времени",
    f_materials: "Материалы",
    materials_hint: "Учебник, ссылки на материалы",
    hw_assign: "Задать задание",
    hw_date: "Задано",
    hw_placeholder: "Что задано ученику…",
    hw_none: "Задание не задано",
    period_prev: "Назад",
    period_next: "Вперёд",
    period_today: "Сегодня",
    faq_title: "Частые вопросы",
    faq_q1: "Как добавить ученика?",
    faq_a1: "Откройте вкладку «Ученики» и нажмите «Добавить ученика». Затем в редактировании укажите имя, цену, время и дни недели урока.",
    faq_q2: "Почему доход считается неверно?",
    faq_a2: "Доход считается по реальным дням уроков. За день учитываются только проведённые уроки, за неделю и месяц — все уроки по выбранным дням недели.",
    faq_q3: "Как посмотреть прошлые периоды?",
    faq_a3: "На странице «Расписание» используйте стрелки назад и вперёд — можно посмотреть любую неделю, месяц или квартал прошлых и будущих лет.",
    faq_q4: "Что даёт Premium Pro?",
    faq_a4: "Безлимит учеников, история оплат, подробная аналитика по дням и уведомления об уроках и оплате.",
    faq_q5: "Где хранятся мои данные?",
    faq_a5: "Данные сохраняются локально в вашем браузере на этом устройстве. Очистка данных браузера удалит их.",
    support_title: "Поддержка",
    support_hint: "Не нашли ответ? Напишите нам",
    support_btn: "Написать в поддержку",
    support_soon: "Поддержка скоро заработает",
  },
  uk: {
    nav_profile: "Профіль",
    profile_title: "Профіль",
    profile_sub: "Аватар, нікнейм і контактні дані",
    p_avatar: "Аватар",
    p_upload: "Завантажити фото",
    p_remove: "Видалити фото",
    p_nickname: "Нікнейм",
    p_fullname: "Ім'я та прізвище",
    p_age: "Вік",
    p_city: "Місто",
    p_email: "Email",
    p_phone: "Телефон",
    p_bio: "Про себе",
    profile_saved: "Зміни зберігаються автоматично",
    settings_nav: "Вигляд меню",
    settings_nav_hint: "Як перемикати сторінки",
    navstyle_bottom: "Панель знизу",
    navstyle_sidebar: "Меню зліва",
    navstyle_top: "Меню справа зверху",
    settings_cards: "Розташування блоків",
    settings_cards_hint: "Як показувати картки статистики",
    cards_grid: "У ряд",
    cards_list: "Стовпчиком",
    cards_compact: "Компактно",
    auto_done: "Автовідмітка уроків",
    auto_done_hint: "Позначати урок проведеним після його часу",
    f_materials: "Матеріали",
    materials_hint: "Підручник, посилання на матеріали",
    hw_assign: "Задати завдання",
    hw_date: "Задано",
    hw_placeholder: "Що задано учню…",
    hw_none: "Завдання не задано",
    period_prev: "Назад",
    period_next: "Вперед",
    period_today: "Сьогодні",
    faq_title: "Часті запитання",
    faq_q1: "Як додати учня?",
    faq_a1: "Відкрийте вкладку «Учні» та натисніть «Додати учня». Потім у редагуванні вкажіть ім'я, ціну, час і дні тижня уроку.",
    faq_q2: "Чому дохід рахується неправильно?",
    faq_a2: "Дохід рахується за реальними днями уроків. За день враховуються лише проведені уроки, за тиждень і місяць — усі уроки за обраними днями тижня.",
    faq_q3: "Як подивитися минулі періоди?",
    faq_a3: "На сторінці «Розклад» використовуйте стрілки назад і вперед — можна переглянути будь-який тиждень, місяць чи квартал минулих і майбутніх років.",
    faq_q4: "Що дає Premium Pro?",
    faq_a4: "Безліміт учнів, історія оплат, детальна аналітика по днях та сповіщення про уроки й оплату.",
    faq_q5: "Де зберігаються мої дані?",
    faq_a5: "Дані зберігаються локально у вашому браузері на цьому пристрої.",
    support_title: "Підтримка",
    support_hint: "Не знайшли відповідь? Напишіть нам",
    support_btn: "Написати у підтримку",
    support_soon: "Підтримка скоро запрацює",
  },
  en: {
    nav_profile: "Profile",
    profile_title: "Profile",
    profile_sub: "Avatar, nickname and contact details",
    p_avatar: "Avatar",
    p_upload: "Upload photo",
    p_remove: "Remove photo",
    p_nickname: "Nickname",
    p_fullname: "Full name",
    p_age: "Age",
    p_city: "City",
    p_email: "Email",
    p_phone: "Phone",
    p_bio: "About me",
    profile_saved: "Changes are saved automatically",
    settings_nav: "Menu style",
    settings_nav_hint: "How to switch pages",
    navstyle_bottom: "Bottom bar",
    navstyle_sidebar: "Left drawer",
    navstyle_top: "Top-right menu",
    settings_cards: "Cards layout",
    settings_cards_hint: "How stat cards are arranged",
    cards_grid: "Row",
    cards_list: "Column",
    cards_compact: "Compact",
    auto_done: "Auto-complete lessons",
    auto_done_hint: "Mark a lesson done once its time has passed",
    f_materials: "Materials",
    materials_hint: "Coursebook, links to materials",
    hw_assign: "Assign homework",
    hw_date: "Assigned",
    hw_placeholder: "What is assigned…",
    hw_none: "No homework assigned",
    period_prev: "Back",
    period_next: "Forward",
    period_today: "Today",
    faq_title: "FAQ",
    faq_q1: "How do I add a student?",
    faq_a1: "Open the Students tab and click Add student, then set name, price, time and weekdays in edit mode.",
    faq_q2: "Why does income look wrong?",
    faq_a2: "Income is based on real lesson dates. The day total counts completed lessons only; week and month totals count all lessons on the selected weekdays.",
    faq_q3: "How do I view past periods?",
    faq_a3: "On the Schedule page use the back and forward arrows to browse any week, month or quarter of past and future years.",
    faq_q4: "What does Premium Pro give me?",
    faq_a4: "Unlimited students, payment history, detailed daily analytics and lesson/payment reminders.",
    faq_q5: "Where is my data stored?",
    faq_a5: "Data is stored locally in your browser on this device.",
    support_title: "Support",
    support_hint: "Didn't find an answer? Write to us",
    support_btn: "Contact support",
    support_soon: "Support is coming soon",
  },
};

export const LOCALES: Record<Language, string> = {
  ru: "ru-RU",
  uk: "uk-UA",
  en: "en-GB",
};



type Ctx = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
  t: (key: string) => string;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setSettings({ ...DEFAULTS, ...(JSON.parse(raw) as Partial<Settings>) });
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("light", settings.theme === "light");
    root.classList.toggle("dark", settings.theme === "dark");
    root.setAttribute("lang", settings.language);
    root.setAttribute("data-palette", settings.palette);
  }, [settings.theme, settings.language, settings.palette]);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    setSettings(DEFAULTS);
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      settings,
      update,
      reset,
      t: (key: string) =>
        strings[settings.language][key] ??
        extraStrings[settings.language][key] ??
        moreStrings[settings.language][key] ??
        uiStrings[settings.language][key] ??
        strings.ru[key] ??
        extraStrings.ru[key] ??
        moreStrings.ru[key] ??
        uiStrings.ru[key] ??

        key,
    }),
    [settings, update, reset],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}

export const CURRENCY_SYMBOL: Record<Settings["currency"], string> = {
  UAH: "₴",
  USD: "$",
  EUR: "€",
};
