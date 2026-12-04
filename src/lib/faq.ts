import type { Language } from "@/lib/app-settings";

export type FaqItem = { q: string; a: string };
export type FaqGroup = { title: string; items: FaqItem[] };

export const FAQ: Record<Language, FaqGroup[]> = {
  ru: [
    {
      title: "Быстрый старт и Кабинет дня",
      items: [
        {
          q: "С чего начать работу и как добавить первого ученика?",
          a: "После входа и короткого онбординга откройте страницу «Ученики» и добавьте первую карточку: имя, предмет или уровень, стоимость, длительность, время и дни недели. Регулярные занятия сразу появятся в «Кабинете», «Расписании» и «Финансах», а приложение подходит для любых индивидуальных уроков — от языков и математики до музыки и подготовки к экзаменам.",
        },
        {
          q: "Как отмечать сегодняшние уроки, переносить их или включить автозавершение?",
          a: "В «Кабинете» у каждого занятия на сегодня есть кнопки подтверждения «Проведён», выдачи домашнего задания, разового переноса и отмены конкретной даты без поломки регулярного расписания. На тарифах Premium и Premium Pro доступен переключатель «Автозавершение уроков» после окончания времени занятия — подтверждённый доход сразу обновляет статистику за день, неделю и месяц.",
        },
      ],
    },
    {
      title: "Длительность, гибкое время и накладки",
      items: [
        {
          q: "Как настроить длительность урока и разное время по дням недели?",
          a: "На любом тарифе (включая Free) в редакторе ученика можно выбрать длительность 30, 45, 60, 90 минут или задать своё значение от 15 до 300 минут — карточки, расписание и календарь покажут точный интервал (например, 16:30–17:15). Там же включите «Своё время по дням», чтобы задать отдельные часы для будней и выходных без создания дубликатов карточек.",
        },
        {
          q: "Как работает проверка накладок при создании и переносе урока?",
          a: "На тарифах Premium и Premium Pro при выборе времени в карточке ученика или переносе занятия в «Кабинете» Digital Tutor проверяет интервал по всем активным ученикам с учётом разовых переносов и отмен. При пересечении появится предупреждение с именем ученика и временем, а уроки «стык встык» (например, 16:30–17:30 и 17:30–18:30) разрешаются свободно.",
        },
      ],
    },
    {
      title: "Материалы, ДЗ и Кабинет ученика",
      items: [
        {
          q: "Где хранить учебники, PDF-файлы и домашние задания?",
          a: "На любом тарифе (включая Free) в карточке ученика можно сохранять ссылки, личные заметки и загружать локальные учебники (PDF, EPUB, аудио и документы — они хранятся прямо в браузере). В отдельном блоке ДЗ на странице «Ученики» вы задаёте текст задания, срок сдачи и в один клик отмечаете статус «Сдано».",
        },
        {
          q: "Как работает приватная ссылка-кабинет (/s) для ученика или родителя?",
          a: "На тарифах Premium и Premium Pro у каждого ученика есть уникальная приватная ссылка /s — её можно скопировать или сразу отправить в Telegram. Ученик или родитель открывает её без регистрации и видит ближайшие уроки с интервалами, кнопку добавления в Google Календарь, актуальные ДЗ, ссылки на материалы и остаток оплаты. Личные заметки репетитора туда не попадают, а саму ссылку можно обновить или отключить в любой момент.",
        },
      ],
    },
    {
      title: "Финансы, оплаты, история и отчёты",
      items: [
        {
          q: "Как вести оплаты, частичные взносы, долги и отделять их от заработка?",
          a: "На странице «Финансы» у каждого ученика показаны колонки «План», «Оплачено», «Долг» и дата следующей оплаты. На любом тарифе (включая Free) работают произвольные и частичные оплаты, быстрые кнопки 50% / 100%, дата и заметки к платежу. В Premium и Premium Pro дополнительно открываются автоотметка после срока и быстрая отправка напоминаний о долге в Telegram. Заработанный доход всегда считается строго по фактически проведённым урокам и не путается с авансами.",
        },
        {
          q: "Как устроена «История» оплат и выгрузка отчётов в CSV и HTML?",
          a: "В «Истории» (тариф Premium Pro) хранятся все платежи ученика с фильтром по периодам: сумму или дату можно исправить на месте, а удаление строки из списка не ломает текущий оплаченный цикл. На вкладке «Финансы → Отчёт» выберите неделю, месяц или свой интервал, чтобы просмотреть статистику и скачать CSV-таблицу для Excel или готовый HTML-отчёт на языке вашего интерфейса.",
        },
      ],
    },
    {
      title: "Расписание, календарь, колокольчик и визитка",
      items: [
        {
          q: "Чем «Расписание» отличается от «Календаря» и как экспортировать уроки?",
          a: "«Расписание» показывает регулярные и перенесённые занятия на любую неделю или месяц, а тепловая карта «Нагрузка по часам» (Premium Pro) выделяет самые плотные часы. «Календарь» хранит заметки к конкретным датам, а на тарифах Premium и Premium Pro позволяет выгрузить уроки в файл .ics или сразу открыть добавление в Google Календарь с точным временем начала и конца.",
        },
        {
          q: "Что показывает колокольчик уведомлений и как поделиться визиткой репетитора?",
          a: "Колокольчик в верхней панели содержит две вкладки: «Напоминания» (ближайшие уроки, неотмеченные занятия, просроченные/сегодняшние оплаты и истечение тарифа) и «Новости» с обновлениями сервиса. В «Профиле» на любом тарифе доступна публичная визитка репетитора (/u) с гибкими настройками приватности для новых клиентов.",
        },
      ],
    },
    {
      title: "Тарифы, языки, оформление и удаление аккаунта",
      items: [
        {
          q: "Чем отличаются Free, Premium и Premium Pro, и в каких валютах цены?",
          a: "Free — до 3 учеников: карточки, загрузка учебников, ДЗ, расписание с длительностью и разным временем по дням недели, календарь с заметками, полные и частичные оплаты (50%/сумма) с заметками и визитка /u. Premium — до 7 учеников, всё из Free плюс личные ссылки учеников /s, автопроверка накладок, автозавершение уроков, автоотметка оплат с Telegram-напоминаниями и экспорт в .ics / Google Календарь. Premium Pro — безлимит учеников, графики доходов, «Нагрузка по часам», «История» оплат, «Отчёт» в CSV и HTML и умные напоминания. На странице тарифов можно выбрать любую из 16 валют; при снижении тарифа лишние карточки безопасно уходят под замок без удаления.",
        },
        {
          q: "Какие есть языки, темы, защита паролем и как полностью удалить аккаунт?",
          a: "Интерфейс переведён на 7 языков (EN, RU, UK, ZH, FR, ES, DE), поддерживает тёмную и светлую темы, 5 цветовых палитр, компактный режим и 3 стиля меню (снизу, сбоку, сверху). У каждого аккаунта свой изолированный 6-значный ID с облачной синхронизацией, установка на экран телефона (PWA), правовые документы (/terms, /privacy, /refund) и кнопка полного удаления аккаунта со всеми данными прямо в «Настройках».",
        },
      ],
    },
  ],
  uk: [
    {
      title: "Швидкий старт і Кабінет дня",
      items: [
        {
          q: "З чого почати роботу і як додати першого учня?",
          a: "Після входу й короткого онбордингу відкрийте сторінку «Учні» та створіть першу картку: ім’я, предмет або рівень, вартість, тривалість, час і дні тижня. Регулярні заняття одразу з’являться в «Кабінеті», «Розкладі» та «Фінансах» — застосунок підходить для будь-яких індивідуальних занять, від мов і математики до музики чи іспитів.",
        },
        {
          q: "Як позначати сьогоднішні уроки, переносити їх або ввімкнути автозавершення?",
          a: "У «Кабінеті» для кожного уроку на сьогодні є кнопки «Проведено», видача домашнього завдання, разове перенесення та скасування конкретної дати без зміни регулярного розкладу. На тарифах Premium і Premium Pro перемикач «Автозавершення уроків» автоматично позначає заняття після завершення часу — підтверджений дохід одразу оновлює статистику за день, тиждень і місяць.",
        },
      ],
    },
    {
      title: "Тривалість, гнучкий час і накладки",
      items: [
        {
          q: "Як задати тривалість уроку та різний час за днями тижня?",
          a: "На будь-якому тарифі (включно з Free) у редакторі учня оберіть 30, 45, 60, 90 хвилин або введіть власну тривалість від 15 до 300 хв — картки, розклад і календар показуватимуть точний інтервал (наприклад, 16:30–17:15). Там же ввімкніть «Свій час за днями» та вкажіть різний час для буднів і вихідних без дублювання картки.",
        },
        {
          q: "Як працює перевірка накладок під час редагування та перенесення?",
          a: "На тарифах Premium і Premium Pro, коли ви обираєте час у картці учня або у вікні перенесення, Digital Tutor перевіряє інтервал проти всіх активних учнів із урахуванням винятків і перенесень. При перетині з’явиться попередження з іменем учня й часом, тоді як заняття «стик у стик» (16:30–17:30 та 17:30–18:30) дозволені вільно.",
        },
      ],
    },
    {
      title: "Матеріали, ДЗ та Кабінет учня",
      items: [
        {
          q: "Де зберігати підручники, PDF-файли та домашні завдання?",
          a: "На будь-якому тарифі (включно з Free) у картці учня можна додавати посилання, приватні нотатки та завантажувати локальні файли підручників (PDF, EPUB, аудіо — зберігаються в пам’яті браузера). В окремому блоці ДЗ на сторінці «Учні» ви задаєте завдання, дату здачі та в один клік перемикаєте статус «Здано».",
        },
        {
          q: "Як працює приватне посилання-кабінет (/s) для учня чи батьків?",
          a: "На тарифах Premium і Premium Pro кожен учень має персональне посилання /s, яке можна скопіювати або надіслати в Telegram. Без реєстрації учень чи батьки бачать найближчі уроки з інтервалами, кнопку додавання в Google Календар, поточні ДЗ, матеріали та залишок оплати. Особисті нотатки репетитора приховані, а посилання можна оновити чи вимкнути будь-коли.",
        },
      ],
    },
    {
      title: "Фінанси, оплати, історія та звіти",
      items: [
        {
          q: "Як вести оплати, часткові внески, борги й не змішувати їх із заробітком?",
          a: "На сторінці «Фінанси» відображаються колонки «План», «Сплачено», «Борг» і дата наступного платежу. На будь-якому тарифі (включно з Free) доступні часткові й довільні внески, кнопки 50% / 100%, вибір дати й нотатки до платежу. У Premium і Premium Pro додатково відкриваються автопозначення після терміну та швидке нагадування про борг у Telegram. Зароблений дохід завжди рахується лише за проведеними уроками.",
        },
        {
          q: "Як працює «Історія» оплат і вивантаження звітів у CSV та HTML?",
          a: "В «Історії» (тариф Premium Pro) зібрані всі платежі учня з фільтром за періодами: можна змінити суму/дату або видалити рядок без скидання поточного оплаченого циклу. На вкладці «Фінанси → Звіт» оберіть тиждень, місяць або свій період, щоб завантажити таблицю CSV для Excel або локалізований HTML-звіт.",
        },
      ],
    },
    {
      title: "Розклад, календар, дзвіночок і візитка",
      items: [
        {
          q: "Чим «Розклад» відрізняється від «Календаря» та як експортувати уроки?",
          a: "«Розклад» показує регулярні й перенесені заняття на будь-який тиждень чи місяць, а теплова карта «Навантаження за годинами» (Premium Pro) визначає пікові години. «Календар» зберігає нотатки до дат, а на тарифах Premium і Premium Pro дає експорт у файл .ics та миттєве додавання в Google Календар із точним часом завершення.",
        },
        {
          q: "Що показує дзвіночок сповіщень і як поділитися візиткою репетитора?",
          a: "Дзвіночок угорі має дві вкладки: «Нагадування» (найближчі та невідмічені уроки, прострочені/сьогоднішні оплати й завершення тарифу) та «Новини» сервісу. У «Профілі» на будь-якому тарифі налаштовується публічна візитка репетитора (/u) з контролем приватності.",
        },
      ],
    },
    {
      title: "Тарифи, мови, дизайн і видалення акаунта",
      items: [
        {
          q: "Чим відрізняються Free, Premium та Premium Pro і які валюти підтримуються?",
          a: "Free — до 3 учнів: картки, завантаження підручників, ДЗ, розклад із тривалістю та різним часом по днях, календар із нотатками, часткові та повні оплати (50%/сума) з нотатками й візитка /u. Premium — до 7 учнів і все з Free плюс приватні посилання /s, автоперевірка накладок, автопозначення уроків, автовідмітка оплат із Telegram-нагадуваннями та експорт у .ics / Google Календар. Premium Pro — безліміт учнів, графіки аналітики, «Навантаження за годинами», «Історія» оплат, «Звіт» із CSV та HTML-експортом і нагадування. Ціни конвертуються в 16 валют; при зниженні тарифу зайві картки лишаються під замком без видалення.",
        },
        {
          q: "Які є мови, теми, захист і як повністю видалити акаунт?",
          a: "Застосунок перекладено 7 мовами (EN, RU, UK, ZH, FR, ES, DE), підтримує темну й світлу теми, 5 палітр, компактний режим і 3 варіанти меню (знизу, збоку, зверху). Кожен акаунт має ізольований 6-значний ID, хмарну синхронізацію, встановлення на екран (PWA), сторінки правил (/terms, /privacy, /refund) і кнопку повного видалення акаунта в «Налаштуваннях».",
        },
      ],
    },
  ],
  en: [
    {
      title: "Quick Start & Today's Workspace",
      items: [
        {
          q: "How do I get started and add my first student?",
          a: "After signing in and completing the short onboarding, open Students and add your first card with name, subject or level, rate, duration, time, and weekly days. Recurring lessons sync right away across Dashboard, Schedule, and Finances, supporting any 1-on-1 tutoring from languages and math to music or test prep.",
        },
        {
          q: "How do I confirm today's classes, reschedule single dates, or use Auto-complete?",
          a: "Each lesson on Today's Dashboard includes quick buttons to mark Done, assign homework, reschedule once, or cancel a single date without changing your weekly routine. On Premium and Premium Pro, Auto-complete lessons confirms sessions automatically once their end time passes—verified income updates daily, weekly, and monthly stats right away.",
        },
      ],
    },
    {
      title: "Duration, Flexible Times & Conflict Checks",
      items: [
        {
          q: "How do I set lesson duration and different times on different weekdays?",
          a: "On every plan (including Free), choose 30, 45, 60, 90 minutes, or any custom duration from 15 to 300 minutes inside the student editor so every view renders the full interval (such as 16:30–17:15). You can also enable Custom time per day for weekday evenings vs. weekend mornings without creating duplicate cards.",
        },
        {
          q: "How does automatic overlap detection work when scheduling or rescheduling?",
          a: "On Premium and Premium Pro, whenever you pick a start time in the student editor or Reschedule modal, Digital Tutor checks the interval against every active student, including date exceptions. Overlapping times trigger a clear warning showing who is booked, while back-to-back lessons (e.g., 16:30–17:30 and 17:30–18:30) pass without friction.",
        },
      ],
    },
    {
      title: "Materials, Homework & Private Student Portal",
      items: [
        {
          q: "Where are textbooks, local PDF files, and homework assignments stored?",
          a: "On every plan (including Free), student cards keep material links, private notes, and local textbook uploads (PDF, EPUB, audio stored safely in your browser). The dedicated Homework panel on Students lets you set assignments with due dates and toggle Submitted status in one click.",
        },
        {
          q: "How does the private Student & Parent Portal (/s) work without login?",
          a: "On Premium and Premium Pro, each student gets a unique /s portal link you can copy or share directly via Telegram. Without creating an account, students or parents see upcoming lesson intervals, 1-tap Google Calendar buttons, active homework, shared materials, and payment balance. Private tutor notes never appear, and you can rotate or disable the link anytime.",
        },
      ],
    },
    {
      title: "Finances, Payments, History & Reports",
      items: [
        {
          q: "How do partial payments, overdue alerts, and confirmed earnings work?",
          a: "Finances displays Plan, Paid, Debt, and next payment due date per student. Every tier (including Free) supports partial and custom amounts, 50% / 100% quick buttons, dates, and payment notes. Premium and Premium Pro add automatic overdue marking and 1-click Telegram debt reminders. Confirmed earnings are always tracked strictly from completed lesson dates so advances never inflate earned revenue.",
        },
        {
          q: "How do Payment History and CSV / HTML reports work?",
          a: "Payment History (Premium Pro) lists every payment with period filters—you can edit an amount or date inline, and deleting a row removes only that log entry without wiping the student's active cycle. Under Finances → Report, pick week, month, or custom dates to export an Excel-ready CSV or a localized HTML report.",
        },
      ],
    },
    {
      title: "Schedule, Calendar, Bell Alerts & Public Profile",
      items: [
        {
          q: "How does Schedule differ from Calendar, and how does export work?",
          a: "Schedule shows weekly and monthly classes plus the Pro Hourly Workload heatmap of peak teaching hours. Calendar manages date-specific notes on all plans, and on Premium and Premium Pro exports exact lesson start/end intervals to .ics files or 1-click Google Calendar events.",
        },
        {
          q: "What does the Notification Bell show and what is the public /u card?",
          a: "The top-left bell offers two tabs: Reminders (upcoming classes, unmarked sessions, overdue/due-today payments, and expiring plans) and News for product updates. On every plan, your Profile lets you customize and share a public /u tutor card with privacy toggles.",
        },
      ],
    },
    {
      title: "Plans, Languages, Themes & Account Control",
      items: [
        {
          q: "How do Free, Premium, and Premium Pro compare across 16 currencies?",
          a: "Free supports up to 3 students with cards, textbook/file uploads, homework, schedule intervals & custom weekday times, calendar notes, full & partial payments (50%/custom) with notes, and your public /u card. Premium raises the limit to 7 students and adds /s student portals, automatic overlap detection, auto-complete lessons, overdue auto-marking & Telegram debt reminders, plus .ics / Google Calendar export. Premium Pro unlocks unlimited students, income charts, Hourly Workload, Payment History, CSV and HTML Report export, and reminders across 16 currencies; downgrades safely lock extra cards instead of deleting them.",
        },
        {
          q: "What languages, themes, sync, and account deletion controls exist?",
          a: "Digital Tutor runs in 7 languages (EN, RU, UK, ZH, FR, ES, DE) with Dark/Light themes, 5 color palettes, compact mode, and 3 navigation layouts (bottom, sidebar, top). Every account gets an isolated 6-digit Profile ID with cloud sync, PWA home-screen install, full legal pages (/terms, /privacy, /refund), and permanent account deletion inside Settings.",
        },
      ],
    },
  ],
  zh: [
    {
      title: "快速入门与今日控制台",
      items: [
        {
          q: "如何开始使用并添加第一位学生？",
          a: "登录并完成简短引导后，打开「学生」页面添加第一张卡片：填写姓名、科目或水平、单价、课时长度与每周上课时间。固定课程会自动同步至「控制台」「课表」与「财务」，适用于语言、数学、音乐、考前辅导等各类一对一教学。",
        },
        {
          q: "如何确认今日课程、单次调课或开启自动完成？",
          a: "在「控制台」每节今日课程卡片上，您可以点击「已完成」、布置作业、仅针对当天调课或取消，而不会破坏每周固定安排。在 Premium 和 Premium Pro 上开启「自动完成课程」后，课程结束时间一到即自动确认，已确认收入实时更新日/周/月统计。",
        },
      ],
    },
    {
      title: "课时长度、按天排课与冲突检测",
      items: [
        {
          q: "如何设置每节课时长以及工作日与周末的不同时间？",
          a: "所有方案（包括 Free）均支持在编辑学生界面中选择 30、45、60、90 分钟或 15–300 分钟自定义时长，卡片、课表和日历都会自动显示完整时段（如 16:30–17:15）；您也可以开启「按天设置时间」，无需重复创建学生卡片。",
        },
        {
          q: "排课或调课时如何检测时间冲突？",
          a: "在 Premium 和 Premium Pro 上编辑学生排课或在「控制台」调课时，系统都会结合所有活跃学生与历史调课记录检查时间区间。若发生重叠会立即发出明确警告提示冲突对象；紧邻接续的课程（如 16:30–17:30 与 17:30–18:30）则可顺畅排课。",
        },
      ],
    },
    {
      title: "学习资料、作业与学生专属门户",
      items: [
        {
          q: "教材、本地 PDF 文件和家庭作业存放在哪里？",
          a: "所有方案（包括 Free）上的学生卡片均支持保存参考链接、私人教学备注以及上传本地教材文件（PDF、EPUB、音频等安全保存在本地浏览器）。在「学生」页面的作业板块，您可以布置作业、设定截止日期并一键标记「已提交」。",
        },
        {
          q: "学生和家长专属门户链接 (/s) 如何使用？",
          a: "在 Premium 和 Premium Pro 上，每位学生都拥有独立的 /s 私密访问链接，可一键复制或直接发送至 Telegram。学生和家长无需注册即可查看近期课程时段、Google 日历添加按钮、当前作业、共享资料与欠款状态。导师私人备注严格保密，链接可随时重置或关闭。",
        },
      ],
    },
    {
      title: "财务收款、历史记录与导出报表",
      items: [
        {
          q: "如何记录部分付款、查看逾期，并将预收款与真实收入分开？",
          a: "「财务」页面为每位学生显示「应收」「已付」「欠款」与下次付款日期。所有方案（包括 Free）均支持自定义部分收款、50%/100% 快捷按钮、日期和收款备注；Premium 与 Premium Pro 额外解锁到期自动标记以及 Telegram 一键催款提醒。实际收入始终按已确认完成的课程计算。",
        },
        {
          q: "付款记录与 CSV / HTML 报表导出怎么使用？",
          a: "「付款记录」(Premium Pro) 按周期汇聚每笔收款，支持直接修改金额或日期，删除记录仅移除流水行而不会清空当前付款周期。前往「财务 → 报表」选择周、月或自定义区间，即可导出兼容 Excel 的 CSV 表格或当前界面语言的 HTML 汇总报告。",
        },
      ],
    },
    {
      title: "课表、日历导出、通知铃铛与公开名片",
      items: [
        {
          q: "「课表」和「日历」有什么区别？如何导出日程？",
          a: "「课表」用于查看任意过去或未来的周/月课程安排，配合 Pro 专享「时段负载」热力图定位高峰时段；「日历」可记录特定日期备忘录，并在 Premium 和 Premium Pro 中支持导出精确含下课时间的 .ics 文件或一键添加到 Google 日历。",
        },
        {
          q: "顶部通知铃铛与公开导师名片 (/u) 有什么功能？",
          a: "左上角铃铛内设「提醒」与「动态」两个标签页：实时提醒即将开始的课程、未确认记录、逾期/今日待收款及方案到期，并展示平台更新动态。在所有方案上，您都可在「个人主页」定制并分享公开导师名片 (/u)。",
        },
      ],
    },
    {
      title: "方案、多语言外观与账户安全控制",
      items: [
        {
          q: "Free、Premium 和 Premium Pro 有什么区别？支持哪些货币？",
          a: "Free 最多管理 3 名学生，包含档案、本地教材上传、作业、含时长及按天设置的课表、日历笔记、全额与部分收款（50%/自定义）及公开名片 /u；Premium 扩展至 7 名学生，解锁 /s 学生门户、自动时间冲突检测、自动完成课程、到期自动标记与 Telegram 催款，以及 .ics / Google 日历导出；Premium Pro 解锁无限学生、日收入图表、时段负载、付款记录、CSV/HTML 报表导出和智能提醒。方案支持 16 种货币自动换算，降级时超额学生卡片会被安全锁定而非删除。",
        },
        {
          q: "支持哪些语言、主题，以及如何彻底删除账户？",
          a: "应用完整支持 7 种语言（EN、RU、UK、ZH、FR、ES、DE）、深浅主题、5 套配色、紧凑模式与 3 种导航栏布局。每个账户拥有独立 6 位数字 ID 与云端同步、密码锁、PWA 桌面安装、完整法律条款页 (/terms, /privacy, /refund)，并在「设置」内提供一键永久注销删除账户功能。",
        },
      ],
    },
  ],
  fr: [
    {
      title: "Démarrage rapide et Tableau de bord",
      items: [
        {
          q: "Par où commencer et comment ajouter mon premier élève ?",
          a: "Après la connexion et l'accueil rapide, ouvrez Élèves pour créer votre première fiche : nom, matière ou niveau, tarif, durée, horaire et jours de la semaine. Vos cours s'affichent aussitôt dans le Tableau de bord, le Planning et les Finances pour toute matière (langues, maths, musique ou examens).",
        },
        {
          q: "Comment valider les cours du jour, reporter une séance ou activer la validation auto ?",
          a: "Sur le Tableau de bord, chaque cours du jour propose des boutons rapides pour marquer Effectué, donner un devoir, reporter ou annuler une date précise sans toucher au planning habituel. Sur Premium et Premium Pro, la Validation automatique des cours confirme vos séances dès l'heure de fin atteinte.",
        },
      ],
    },
    {
      title: "Durée, horaires variables et détection de conflits",
      items: [
        {
          q: "Comment définir la durée du cours et des horaires différents selon les jours ?",
          a: "Sur toutes les formules (y compris Free), choisissez 30, 45, 60, 90 min ou une durée libre de 15 à 300 minutes dans la fiche élève : chaque écran affiche l'intervalle exact (ex. 16:30–17:15). Activez également l'Horaire personnalisé par jour pour éviter les fiches en double.",
        },
        {
          q: "Comment fonctionne la détection de conflits d'horaires ?",
          a: "Sur Premium et Premium Pro, lorsque vous choisissez un créneau lors de la modification d'une fiche ou d'un report, Digital Tutor compare l'intervalle avec tous vos élèves actifs et exceptions datées. Tout chevauchement déclenche une alerte claire, tandis que les cours enchaînés (16:30–17:30 puis 17:30–18:30) restent autorisés.",
        },
      ],
    },
    {
      title: "Supports, Devoirs et Espace privé Élève",
      items: [
        {
          q: "Où sont enregistrés les manuels PDF, liens et devoirs ?",
          a: "Sur toutes les formules (y compris Free), chaque fiche élève regroupe vos liens, notes privées et fichiers locaux importés (PDF, EPUB, audio stockés dans le navigateur). Le bloc Devoirs de la page Élèves permet de créer des tâches avec échéance et de cocher Rendu en un clic.",
        },
        {
          q: "Comment fonctionne le lien privé Espace Élève & Parent (/s) ?",
          a: "Avec Premium et Premium Pro, chaque élève dispose d'un lien privé unique /s à copier ou envoyer sur Telegram. Sans mot de passe, l'élève ou ses parents consultent les prochains créneaux, l'ajout à Google Agenda, les devoirs en cours, les supports et le solde à payer. Vos notes privées restent invisibles et le lien est révocable à tout moment.",
        },
      ],
    },
    {
      title: "Finances, paiements, historique et rapports",
      items: [
        {
          q: "Comment suivre acomptes, retards et distinguer les paiements des revenus acquis ?",
          a: "La page Finances affiche Prévu, Payé, Reste et la date d'échéance. Toutes les formules (y compris Free) permettent les paiements partiels ou libres (50% / 100%), la date et les notes ; Premium et Premium Pro ajoutent le marquage automatique après échéance et les rappels Telegram. Vos revenus confirmés proviennent toujours uniquement des cours effectués.",
        },
        {
          q: "Comment fonctionnent l'Historique et l'export CSV / HTML ?",
          a: "L'Historique (Premium Pro) rassemble tous les règlements avec filtres par période : vous pouvez modifier un montant ou supprimer une ligne sans perdre le cycle payé en cours. Sous Finances → Rapport, choisissez une semaine, un mois ou une plage libre pour télécharger un CSV Excel ou un bilan HTML dans votre langue.",
        },
      ],
    },
    {
      title: "Planning, Calendrier, Cloche et Carte publique",
      items: [
        {
          q: "Quelle différence entre Planning et Calendrier, et comment exporter ?",
          a: "Le Planning affiche vos cours hebdomadaires/mensuels et la carte de Charge horaire (Premium Pro). Le Calendrier gère vos mémos par date, et avec Premium / Premium Pro exporte les créneaux vers .ics ou Google Agenda.",
        },
        {
          q: "Que contient la cloche de notifications et à quoi sert la carte publique /u ?",
          a: "La cloche en haut à gauche propose deux onglets : Alertes (cours imminents, séances non validées, paiements dus ou en retard, fin d'abonnement) et Actus pour les nouveautés. Dans votre Profil, votre carte professeur publique (/u) est disponible sur toutes les formules.",
        },
      ],
    },
    {
      title: "Offres, langues, apparence et suppression du compte",
      items: [
        {
          q: "Quelles différences entre Free, Premium et Premium Pro sur 16 devises ?",
          a: "Free gère jusqu'à 3 élèves avec fiches, import de manuels, devoirs, planning avec durées et horaires par jour, calendrier à mémos, paiements complets ou partiels (50%/libre) et carte /u. Premium passe à 7 élèves et ajoute le portail /s, la détection automatique des conflits, la validation auto des cours, le marquage auto avec rappels Telegram et l'export .ics / Google Agenda. Premium Pro offre élèves illimités, graphiques de revenus, Charge horaire, Historique, Rapport CSV et HTML et rappels ; 16 devises sont converties automatiquement et une baisse d'offre verrouille les fiches en trop sans rien supprimer.",
        },
        {
          q: "Quelles langues, thèmes, synchronisation et suppression de compte sont inclus ?",
          a: "L'application existe en 7 langues (EN, RU, UK, ZH, FR, ES, DE) avec modes sombre/clair, 5 palettes, mode compact et 3 styles de navigation. Chaque compte possède un ID à 6 chiffres isolé avec synchro cloud, installation PWA, pages légales (/terms, /privacy, /refund) et suppression définitive du compte dans les Paramètres.",
        },
      ],
    },
  ],
  es: [
    {
      title: "Inicio rápido y Panel de hoy",
      items: [
        {
          q: "¿Cómo empiezo y añado mi primer alumno?",
          a: "Tras iniciar sesión y completar la bienvenida rápida, abre Alumnos para añadir tu primera ficha: nombre, materia o nivel, tarifa, duración, hora y días semanales. Las clases aparecen al instante en Panel, Horario y Finanzas, sirviendo para idiomas, matemáticas, música o preparación de exámenes.",
        },
        {
          q: "¿Cómo confirmo las clases de hoy, reprogramo un día o activo Auto-completar?",
          a: "En el Panel de hoy cada clase incluye botones rápidos para marcar Hecha, asignar tarea, reprogramar o cancelar una fecha puntual sin alterar el horario semanal. En Premium y Premium Pro, Auto-completar clases confirma la sesión automáticamente al pasar su hora de fin.",
        },
      ],
    },
    {
      title: "Duración, horarios flexibles y detección de solapes",
      items: [
        {
          q: "¿Cómo configuro la duración y distintas horas según el día de la semana?",
          a: "En cualquier plan (incluido Free), el editor del alumno te permite elegir 30, 45, 60, 90 minutos o una duración libre entre 15 y 300 min para mostrar el tramo completo (p. ej. 16:30–17:15), así como activar Hora personalizada por día sin duplicar fichas.",
        },
        {
          q: "¿Cómo detecta el sistema los conflictos de horario al crear o reprogramar?",
          a: "En Premium y Premium Pro, al elegir una hora en la ficha o en la ventana Reprogramar, Digital Tutor compara el intervalo con todos los alumnos activos y sus excepciones. Si hay cruce muestra un aviso claro, mientras que las clases seguidas (16:30–17:30 y 17:30–18:30) se permiten sin bloqueos.",
        },
      ],
    },
    {
      title: "Materiales, Tareas y Portal privado de Alumno",
      items: [
        {
          q: "¿Dónde se guardan los libros PDF, enlaces y tareas?",
          a: "En todos los planes (incluido Free), cada ficha guarda enlaces, notas privadas y archivos locales subidos (PDF, EPUB o audio almacenados en el navegador). El bloque Tareas en Alumnos te permite fijar deberes con fecha límite y marcar Entregada con un clic.",
        },
        {
          q: "¿Cómo funciona el enlace privado (/s) para alumnos o padres?",
          a: "Con Premium y Premium Pro, cada alumno tiene un enlace privado /s que puedes copiar o enviar por Telegram. Sin cuenta previa, alumno o padres ven sus próximas clases con intervalos, botón para Google Calendar, tareas pendientes, materiales y saldo. Tus notas privadas quedan ocultas y puedes rotar o desactivar el enlace cuando quieras.",
        },
      ],
    },
    {
      title: "Finanzas, pagos, historial e informes",
      items: [
        {
          q: "¿Cómo gestiono pagos parciales, deudas y separo los cobros de los ingresos?",
          a: "En Finanzas ves Plan, Pagado, Saldo y próxima fecha de cobro. Todos los planes (incluido Free) admiten pagos parciales (50% / libre), fecha y notas; Premium y Premium Pro añaden el marcado automático tras vencer la fecha y avisos por Telegram. Los ingresos confirmados siempre se calculan solo sobre clases realizadas.",
        },
        {
          q: "¿Cómo funcionan el Historial de pagos y la exportación a CSV y HTML?",
          a: "Historial (Premium Pro) reúne todos los abonos con filtros por fecha: puedes editar importes o borrar filas de registro sin perder el ciclo activo pagado. En Finanzas → Informe selecciona semana, mes o rango propio para descargar una hoja CSV para Excel o un informe HTML en tu idioma.",
        },
      ],
    },
    {
      title: "Horario, Calendario, Campana y Perfil público",
      items: [
        {
          q: "¿En qué se diferencia Horario de Calendario y cómo se exportan las clases?",
          a: "Horario muestra las sesiones semanales y mensuales junto al mapa Carga horaria (Premium Pro). Calendario sirve para notas en fechas concretas, y en Premium y Premium Pro exporta tus clases a archivos .ics o Google Calendar.",
        },
        {
          q: "¿Qué muestra la campana superior y cómo funciona la tarjeta pública /u?",
          a: "La campana superior incluye dos pestañas: Avisos (próximas clases, sesiones sin marcar, cobros vencidos/de hoy y caducidad de plan) y Novedades del servicio. En Perfil puedes personalizar y compartir tu tarjeta pública de profesor (/u) en cualquier plan.",
        },
      ],
    },
    {
      title: "Planes, idiomas, diseño y eliminación de cuenta",
      items: [
        {
          q: "¿Qué diferencia Free, Premium y Premium Pro en las 16 divisas?",
          a: "Free admite hasta 3 alumnos con fichas, subida de manuales, tareas, horario con duraciones y horas por día, notas de calendario, pagos totales y parciales (50%/libre) con notas y tarjeta /u. Premium amplía a 7 alumnos y añade portal /s, detección automática de solapes, auto-completar clases, marcado automático con avisos en Telegram y exportación .ics / Google Calendar. Premium Pro desbloquea alumnos ilimitados, gráficas diarias, Carga horaria, Historial, Informe CSV y HTML y recordatorios en 16 divisas; si bajas de plan, las fichas extra se bloquean sin borrarse.",
        },
        {
          q: "¿Qué idiomas, temas, sincronización y borrado de cuenta ofrece la app?",
          a: "Está disponible en 7 idiomas (EN, RU, UK, ZH, FR, ES, DE) con tema claro/oscuro, 5 paletas, vista compacta y 3 diseños de menú. Cada usuario tiene su ID único de 6 dígitos con sincronización nube, instalación PWA, textos legales (/terms, /privacy, /refund) y eliminación total de cuenta en Ajustes.",
        },
      ],
    },
  ],
  de: [
    {
      title: "Schnellstart & Heutige Übersicht",
      items: [
        {
          q: "Wie starte ich und lege meinen ersten Schüler an?",
          a: "Öffnen Sie nach Anmeldung und kurzem Onboarding den Bereich Schüler und erstellen Sie eine Karte mit Name, Fach oder Niveau, Honorar, Dauer, Uhrzeit und Wochentagen. Regelmäßige Termine erscheinen sofort in Übersicht, Stundenplan und Finanzen — ideal für Sprachen, Mathe, Musik oder Prüfungsvorbereitung.",
        },
        {
          q: "Wie bestätige ich heutige Stunden, verschiebe einzelne Termine oder nutze Auto-Abschluss?",
          a: "In der Übersicht bietet jede heutige Stunde Schnellbuttons für Erledigt, Hausaufgaben, einmaliges Verschieben oder Absagen ohne den Wochenplan zu verändern. In Premium und Premium Pro bestätigt Auto-Abschluss gehaltene Stunden automatisch nach Unterrichtsende.",
        },
      ],
    },
    {
      title: "Dauer, flexible Zeiten & Konfliktprüfung",
      items: [
        {
          q: "Wie stelle ich Unterrichtsdauer und unterschiedliche Zeiten je Wochentag ein?",
          a: "In jedem Tarif (auch Free) wählen Sie im Schüler-Editor 30, 45, 60, 90 Minuten oder eine eigene Dauer (15–300 Min), sodass überall das exakte Zeitfenster (z. B. 16:30–17:15) steht, und aktivieren bei Bedarf Eigene Zeit pro Tag statt doppelte Karten anzulegen.",
        },
        {
          q: "Wie funktioniert die automatische Überschneidungsprüfung?",
          a: "In Premium und Premium Pro prüft Digital Tutor beim Wählen einer Uhrzeit das Zeitfenster gegen alle aktiven Schüler inklusive Ausnahmen. Bei Konflikten erscheint eine Warnung; nahtlose Anschlussstunden (16:30–17:30 und 17:30–18:30) sind jederzeit möglich.",
        },
      ],
    },
    {
      title: "Materialien, Hausaufgaben & Privates Schülerportal",
      items: [
        {
          q: "Wo werden Lehrbücher, lokale PDF-Dateien und Hausaufgaben gespeichert?",
          a: "In allen Tarifen (inklusive Free) speichert jede Schülerkarte Links, private Notizen sowie lokale Datei-Uploads (PDF, EPUB oder Audio direkt im Browser). Im Aufgabenbereich vergeben Sie Hausaufgaben mit Frist und markieren Abgegeben mit einem Klick.",
        },
        {
          q: "Wie funktioniert der private Portal-Link (/s) für Schüler und Eltern?",
          a: "In Premium und Premium Pro erhält jeder Schüler einen eigenen /s-Link zum Kopieren oder Senden über Telegram. Ohne Login sehen Schüler oder Eltern kommende Termine samt Endzeit, Google-Kalender-Buttons, Hausaufgaben, Materialien und Saldo. Private Notizen bleiben verborgen.",
        },
      ],
    },
    {
      title: "Finanzen, Zahlungen, Verlauf & Berichte",
      items: [
        {
          q: "Wie verwalte ich Teilzahlungen, Fälligkeiten und trenne Zahlungen vom Verdienst?",
          a: "Unter Finanzen sehen Sie Soll, Bezahlt, Offen und das nächste Zahlungsziel. Alle Tarife (auch Free) bieten Teilbeträge (50% / eigener Betrag), Datum und Notizen; Premium und Premium Pro aktivieren Auto-Status nach Fälligkeit und Telegram-Hinweise. Bestätigte Einnahmen zählen immer strikt nach gehaltenen Stunden.",
        },
        {
          q: "Wie arbeiten Zahlungsverlauf und der CSV / HTML-Export?",
          a: "Der Zahlungsverlauf (Premium Pro) bündelt alle Buchungen mit Datumsfiltern — Beträge lassen sich bearbeiten und Listeneinträge löschen, ohne den aktiven Bezahlzyklus zu verlieren. Unter Finanzen → Bericht exportieren Sie Wochen-, Monats- oder freie Zeiträume als Excel-CSV oder lokalisierten HTML-Bericht.",
        },
      ],
    },
    {
      title: "Stundenplan, Kalender, Glocke & Öffentliche Karte",
      items: [
        {
          q: "Wie unterscheiden sich Stundenplan und Kalender, und wie klappt der Export?",
          a: "Der Stundenplan zeigt Wochen- und Monatsansichten samt der Pro-Heatmap Stundenlast. Der Kalender speichert Tagesnotizen und exportiert in Premium und Premium Pro exakte Zeitintervalle als .ics-Datei oder direkt in Google Kalender.",
        },
        {
          q: "Was zeigt die Benachrichtigungsglocke und wofür ist die /u-Profilkarte?",
          a: "Die Glocke oben links bietet zwei Tabs: Hinweise (anstehende und unbestätigte Stunden, fällige/überfällige Zahlungen, auslaufende Tarife) und Neuigkeiten zur App. In jedem Tarif teilen Sie im Profil Ihre öffentliche Tutorenkarte (/u) mit Sichtbarkeitskontrolle.",
        },
      ],
    },
    {
      title: "Tarife, Sprachen, Design & Kontolöschung",
      items: [
        {
          q: "Wie unterscheiden sich Free, Premium und Premium Pro in 16 Währungen?",
          a: "Free umfasst bis zu 3 Schüler mit Karten, Datei-Uploads, Hausaufgaben, Plan mit Dauer und Tageszeiten, Kalendernotizen, Voll- & Teilzahlungen (50%/frei) mit Notizen und /u-Karte. Premium erweitert auf 7 Schüler inklusive /s-Portal, automatischer Konfliktprüfung, Auto-Abschluss, Auto-Status mit Telegram-Erinnerungen und .ics / Google Kalender-Export. Premium Pro bietet unbegrenzte Schüler, Einkommenscharts, Stundenlast, Verlauf, CSV- und HTML-Berichte sowie Erinnerungen in 16 Währungen; beim Downgrade bleiben überzählige Karten sicher gesperrt.",
        },
        {
          q: "Welche Sprachen, Designs, Sync-Optionen und Kontokontrollen gibt es?",
          a: "Verfügbar in 7 Sprachen (EN, RU, UK, ZH, FR, ES, DE) mit Hell-/Dunkel-Modus, 5 Farbpaletten, Kompaktansicht und 3 Navigationsstilen. Jedes Konto hat eine isolierte 6-stellige ID mit Cloud-Sync, Passwortschutz, PWA-Installation, Rechtstexten (/terms, /privacy, /refund) sowie vollständiger Kontolöschung in den Einstellungen.",
        },
      ],
    },
  ],
};
