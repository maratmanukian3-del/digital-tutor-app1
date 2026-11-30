import type { Language } from "@/lib/app-settings";

export type FaqItem = { q: string; a: string };
export type FaqGroup = { title: string; items: FaqItem[] };

export const FAQ: Record<Language, FaqGroup[]> = {
  ru: [
    {
      title: "Начало работы",
      items: [
        {
          q: "С чего начать работу в Digital Tutor?",
          a: "После входа и короткого заполнения профиля добавьте первого ученика на странице «Ученики»: укажите имя, предмет или уровень, стоимость урока, время и дни недели. Регулярные занятия сразу появятся в «Кабинете», «Расписании» и «Финансах».",
        },
        {
          q: "Для каких предметов подходит приложение?",
          a: "Для любых индивидуальных и частных занятий: языков, математики, музыки, программирования или подготовки к экзаменам. Предмет и расписание по дням недели вы задаёте сами.",
        },
      ],
    },
    {
      title: "Ученики, уроки и домашние задания",
      items: [
        {
          q: "Как редактировать, переносить или отменять уроки?",
          a: "Нажмите «Редактировать» в карточке ученика, чтобы обновить контакты, цену или дни недели. В «Кабинете» у каждого сегодняшнего занятия есть быстрые кнопки для домашнего задания, переноса на другую дату/время и отмены конкретного урока без изменения регулярного расписания.",
        },
        {
          q: "Где хранятся материалы и домашние задания?",
          a: "Учебники, ссылки и заметки хранятся в карточке ученика, а домашние задания — в отдельном блоке на странице «Ученики» с датой выдачи и отметкой о сдаче.",
        },
      ],
    },
    {
      title: "Финансы, оплаты и история",
      items: [
        {
          q: "Как записать оплату, увидеть долг или исправить сумму?",
          a: "На странице «Финансы» у каждого ученика показаны три колонки: «План», «Оплачено» и «Долг». Сумму оплаты можно ввести сразу в поле на карточке (или нажать быстрые кнопки 50% / 100%) и сохранить. Если ввели неверную сумму, нажмите «Убрать оплату», чтобы обнулить текущий расчёт и записать оплату заново. Просроченная неоплаченная сумма подсвечивается красным.",
        },
        {
          q: "Как работает «История» и что происходит при удалении записи?",
          a: "В «Истории» (тариф Premium Pro) собраны все платежи ученика с фильтром по периодам. Там можно отредактировать сумму/дату платежа или удалить строку из списка истории — удаление или очистка истории убирает только саму запись в списке и не сбрасывает текущий статус оплаты ученика.",
        },
      ],
    },
    {
      title: "Отчёты, экспорт и расписание",
      items: [
        {
          q: "Как работают отчёты и на каком языке выгружается HTML?",
          a: "На вкладке «Финансы → Отчёт» (доступно в Premium Pro) можно выбрать неделю, месяц или свой период, посмотреть проведённые уроки, заработок и поступления, а также скачать таблицу CSV (для Excel) или готовый HTML-отчёт. Язык HTML-отчёта и его заголовков берётся из языка, выбранного вами в приложении.",
        },
        {
          q: "Что показывает «Нагрузка по часам» и чем расписание отличается от календаря?",
          a: "«Расписание» показывает регулярные и перенесённые уроки на любую прошлую или будущую неделю/месяц, а тепловая карта «Нагрузка по часам» (в Premium Pro) помогает увидеть самые загруженные часы по дням недели. «Календарь» предназначен для заметок на конкретные даты и экспорта расписания в .ics или Google Календарь.",
        },
      ],
    },
    {
      title: "Язык, профиль и сохранение данных",
      items: [
        {
          q: "На каком языке открывается новый аккаунт и как его сменить?",
          a: "Каждый новый аккаунт создаётся на английском языке по умолчанию. Вы в любой момент можете выбрать один из 7 языков (EN, RU, UK, ZH, FR, ES, DE) в «Настройках» или на главной странице — выбранный язык сохраняется для вашего аккаунта.",
        },
        {
          q: "Где сохраняются данные и как они изолированы?",
          a: "У каждого аккаунта есть свой 6-значный ID профиля и изолированное хранилище (ученики, оплаты, заметки, настройки и тариф не пересекаются между аккаунтами). Данные синхронизируются с базой при подключённом облаке и сохраняются в этом браузере в локальном режиме; для дополнительной копии удобно выгружать отчёты CSV/HTML и расписание .ics.",
        },
      ],
    },
    {
      title: "Тарифы и напоминания",
      items: [
        {
          q: "Чем отличаются Free, Premium и Premium Pro?",
          a: "Free — до 3 учеников, карточки, расписание, календарь, базовый учёт оплат и профиль. Premium — до 7 учеников и автоотметка оплат в «Финансах». Premium Pro — безлимит учеников, графики аналитики по дням, «Нагрузка по часам» в расписании, «История» оплат по каждому ученику, «Отчёт» с экспортом в CSV и HTML, а также напоминания об уроках и оплатах.",
        },
        {
          q: "Что происходит при окончании или снижении тарифа?",
          a: "Лишние карточки учеников не удаляются — они остаются под замком, а в «Финансах», расчётах и домашних заданиях учитываются только ученики в пределах активного тарифа. Выбор тарифа на сайте сейчас работает без списания денег; напоминания Pro приходят, пока приложение открыто.",
        },
      ],
    },
  ],
  uk: [
    {
      title: "Початок роботи",
      items: [
        {
          q: "З чого почати роботу в Digital Tutor?",
          a: "Після входу й короткого заповнення профілю додайте першого учня на сторінці «Учні»: вкажіть ім’я, предмет або рівень, ціну уроку, час і дні тижня. Регулярні заняття одразу з’являться в «Кабінеті», «Розкладі» та «Фінансах».",
        },
        {
          q: "Для яких предметів підходить застосунок?",
          a: "Для будь-яких індивідуальних занять: мов, математики, музики, програмування чи підготовки до іспитів. Предмет і розклад за днями тижня ви задаєте самі.",
        },
      ],
    },
    {
      title: "Учні, уроки та домашні завдання",
      items: [
        {
          q: "Як редагувати, переносити або скасовувати уроки?",
          a: "Натисніть «Редагувати» в картці учня, щоб змінити контакти, ціну чи дні тижня. У «Кабінеті» для кожного сьогоднішнього уроку є швидкі кнопки домашнього завдання, перенесення на іншу дату/час та скасування одного заняття без зміни загального розкладу.",
        },
        {
          q: "Де зберігаються матеріали та домашні завдання?",
          a: "Матеріали, посилання й нотатки зберігаються в картці учня, а домашні завдання — в окремому блоці на сторінці «Учні» з датою та відміткою про здачу.",
        },
      ],
    },
    {
      title: "Фінанси, оплати та історія",
      items: [
        {
          q: "Як записати оплату, побачити борг або виправити суму?",
          a: "У «Фінансах» для кожного учня показані три колонки: «План», «Сплачено» та «Борг». Введіть суму одразу в картці (або натисніть 50% / 100%) і збережіть оплату. Якщо ввели помилкову суму, натисніть «Прибрати оплату», щоб скинути поточний платіж і записати заново. Прострочений борг підсвічується червоним.",
        },
        {
          q: "Як працює «Історія» і що змінює видалення запису?",
          a: "У «Історії» (тариф Premium Pro) зібрано всі платежі учня з фільтром за періодом. Там можна відредагувати платіж або видалити рядок зі списку історії — видалення чи очищення історії прибирає лише запис зі списку й не скидає поточний статус оплати учня.",
        },
      ],
    },
    {
      title: "Звіти, експорт і розклад",
      items: [
        {
          q: "Як працюють звіти та якою мовою формується HTML?",
          a: "На вкладці «Фінанси → Звіт» (доступно в Premium Pro) можна обрати тиждень, місяць або довільний період, переглянути проведені уроки, заробіток і надходження, а також завантажити CSV (для Excel) або HTML-звіт. Мова HTML-звіту відповідає мові, обраній вами в інтерфейсі застосунку.",
        },
        {
          q: "Що показує «Завантаження по годинах» і чим розклад відрізняється від календаря?",
          a: "«Розклад» показує регулярні та перенесені заняття за будь-який тиждень чи місяць, а теплова карта «Завантаження по годинах» (у Premium Pro) показує найщільніші години за днями тижня. «Календар» призначений для нотаток на конкретні дати та експорту в .ics або Google Календар.",
        },
      ],
    },
    {
      title: "Мова, профіль і збереження даних",
      items: [
        {
          q: "Якою мовою відкривається новий акаунт і як її змінити?",
          a: "Кожен новий акаунт запускається англійською мовою за замовчуванням. Ви будь-коли можете обрати одну з 7 мов (EN, RU, UK, ZH, FR, ES, DE) у «Налаштуваннях» або на головній — мова зберігається саме для вашого акаунта.",
        },
        {
          q: "Де зберігаються дані та як вони розділені між акаунтами?",
          a: "Кожен акаунт має власний 6-значний ID профілю й ізольовані дані (учні, оплати, нотатки, налаштування та підписка не перетинаються). Дані синхронізуються з хмарною базою за наявності підключення та зберігаються в цьому браузері локально; додатково можна завантажувати звіти CSV/HTML і .ics.",
        },
      ],
    },
    {
      title: "Тарифи та нагадування",
      items: [
        {
          q: "Чим відрізняються Free, Premium та Premium Pro?",
          a: "Free — до 3 учнів, картки, розклад, календар, базовий облік оплат і профіль. Premium — до 7 учнів і автовідмітка оплат у «Фінансах». Premium Pro — безліміт учнів, графіки аналітики, «Завантаження по годинах» у розкладі, «Історія» оплат кожного учня, «Звіт» з експортом CSV/HTML і нагадування.",
        },
        {
          q: "Що буде при завершенні або зниженні тарифу?",
          a: "Зайві картки не видаляються — вони блокуються замком, а у фінансах і завданнях враховуються лише учні в межах активного ліміту. Перемикання тарифу зараз працює без списання грошей; нагадування Pro працюють, поки застосунок відкрито.",
        },
      ],
    },
  ],
  en: [
    {
      title: "Getting started",
      items: [
        {
          q: "How do I start using Digital Tutor?",
          a: "After signing up and completing the quick profile setup, add your first student on Students with their name, subject or level, lesson price, time, and weekdays. Recurring lessons immediately appear in Dashboard, Schedule, and Finances.",
        },
        {
          q: "Which subjects are supported?",
          a: "Any private or 1-on-1 tutoring subject — languages, math, music, coding, test prep, and more. You configure the subject, price, and weekly schedule yourself.",
        },
      ],
    },
    {
      title: "Students, lessons & homework",
      items: [
        {
          q: "How do I edit a student, reschedule, or cancel a single lesson?",
          a: "Click Edit on a student card to update contacts, rate, or weekly days. On Dashboard, each lesson today includes quick actions to assign homework, reschedule to another date/time, or cancel a single session without changing the weekly template.",
        },
        {
          q: "Where are materials and homework stored?",
          a: "Study links, textbooks, and notes live in each student card. Homework is managed on the Students page with assigned dates and submission status.",
        },
      ],
    },
    {
      title: "Finances, payments & history",
      items: [
        {
          q: "How do I record a payment, see debt, or fix a wrong amount?",
          a: "Each card in Finances shows three clear columns: Plan, Paid, and Debt. Enter an amount directly on the card (or tap 50% / 100%) and save. Need to re-enter a payment? Click Clear payment on the card to reset the current cycle and record the right amount. Overdue debt is highlighted in red.",
        },
        {
          q: "How does Payment History work when I delete a row?",
          a: "Payment History (Premium Pro) lists every payment for a student with period filtering. You can edit any entry inline or delete/clear log rows — removing a history entry only cleans up that log row and keeps the student's current payment status intact.",
        },
      ],
    },
    {
      title: "Reports, export & schedule",
      items: [
        {
          q: "How do Financial Reports and HTML export language work?",
          a: "Finances → Report (available in Premium Pro) summarizes taught lessons, confirmed income, payments received, and debt for any week, month, or custom range, with one-click CSV (Excel) and HTML download. Exported HTML reports use the language currently selected in your app settings (not a random OS guess).",
        },
        {
          q: "What is Hourly Workload and how does Schedule differ from Calendar?",
          a: "Schedule shows recurring and rescheduled lessons for any past or future week or month, and includes the Hourly Workload heatmap in Premium Pro so you can spot peak hours. Calendar stores date-specific notes and lets you export lessons to .ics or Google Calendar.",
        },
      ],
    },
    {
      title: "Language, profile & data sync",
      items: [
        {
          q: "What language does a new account start in, and can I change it?",
          a: "Every newly created account starts in English by default. You can switch between all 7 languages (EN, RU, UK, ZH, FR, ES, DE) at any time in Settings or on the landing page, and your choice stays saved for your account.",
        },
        {
          q: "Where is my data stored and how is account isolation handled?",
          a: "Each account gets its own 6-digit Profile ID and strictly isolated data (students, payments, notes, settings, and subscription never mix across accounts). Data syncs to the cloud database when configured and persists per account in your browser in standalone mode; CSV/HTML reports and .ics files give you instant offline backups anytime.",
        },
      ],
    },
    {
      title: "Plans & reminders",
      items: [
        {
          q: "What is included in Free, Premium, and Premium Pro?",
          a: "Free supports up to 3 active students, records, homework, schedule, calendar notes, basic Finances, and public profile. Premium raises the limit to 7 students and unlocks auto-marking in Finances. Premium Pro unlocks unlimited students, daily income analytics, Schedule Hourly Workload, per-student Payment History, Financial Report with CSV/HTML export, and reminders.",
        },
        {
          q: "What happens if a plan expires or is downgraded?",
          a: "Extra student cards are never deleted — they stay locked, while Finances, totals, and homework reflect students within your active plan limit. Plan selection currently works without billing charges; Pro reminders run while the app is open.",
        },
      ],
    },
  ],
  zh: [
    {
      title: "开始使用",
      items: [
        {
          q: "如何在 Digital Tutor 中开始？",
          a: "注册并完成简短资料填写后，在“学生”页面添加第一位学生，填写姓名、科目/等级、课时费、上课时间与星期几。固定课程会自动同步到工作台、日程和财务页面。",
        },
        {
          q: "支持哪些教学科目？",
          a: "支持所有一对一或私人辅导科目（语言、数学、音乐、编程、考前冲刺等），科目、价格和每周上课日均可自定义。",
        },
      ],
    },
    {
      title: "学生、课程与作业",
      items: [
        {
          q: "如何编辑学生、调课或取消单节课程？",
          a: "点击学生卡片上的“编辑”可修改联系方式、课时费或上课日。在工作台的今日课程列表中，可直接布置作业、调课到其他日期/时间或取消当天课程，而不影响每周常规安排。",
        },
        {
          q: "教材和家庭作业存放在哪里？",
          a: "教材与链接保存在学生卡片中；家庭作业位于“学生”页面的作业区域，记录布置日期及提交状态。",
        },
      ],
    },
    {
      title: "财务、付款与历史记录",
      items: [
        {
          q: "如何登记收款、查看欠款或修改误填金额？",
          a: "“财务”页面每张学生卡片都直接展示三列：计划应付、已付、欠款。在卡片输入框填写金额（或点击 50% / 100% 快捷按钮）即可保存。若输入有误，可点击“清除付款”重置本周期并重新录入；逾期未付金额会以红色高亮。",
        },
        {
          q: "删除“历史记录”中的条目会影响当前已付状态吗？",
          a: "“付款历史”（Premium Pro 功能）按时间段展示学生的所有收款流水，支持行内修改金额/日期或删除列表记录。删除或清空历史记录仅移除日志条目，不会清除学生当前的已付周期状态。",
        },
      ],
    },
    {
      title: "报表、导出与日程",
      items: [
        {
          q: "财务报表如何使用？HTML 导出采用什么语言？",
          a: "“财务 → 财务报表”（Premium Pro 功能）可按周、月或自定义时间段汇总授课数、确认收入、实收与欠款，并支持导出 CSV（Excel 可打开）和 HTML 报表。HTML 报表的标题与字段始终使用您在应用设置中选择的语言。",
        },
        {
          q: "“按小时负载分析”是什么？日程与日历有何区别？",
          a: "“日程”显示过去和未来每周/每月的常规及调课安排，Premium Pro 还提供按小时课程热力图。“日历”用于记录每日备忘，并支持导出 .ics 或添加至 Google 日历。",
        },
      ],
    },
    {
      title: "语言、资料与数据同步",
      items: [
        {
          q: "新账号默认使用什么语言？可以更改吗？",
          a: "所有新创建的账号默认从英语 (EN) 开始。您随时可在“设置”或首页切换为任意 7 种语言（EN、RU、UK、ZH、FR、ES、DE），切换后会自动保存至当前账号。",
        },
        {
          q: "数据存储在哪里？不同账号会混淆吗？",
          a: "每个账号拥有独立的 6 位数字资料 ID，学生、付款、日历笔记、设置与套餐严格隔离。配置云端后数据会同步至数据库，独立本地模式下则按账号安全保存在当前浏览器中；您也可以随时导出 CSV/HTML 或 .ics 备份。",
        },
      ],
    },
    {
      title: "套餐与提醒",
      items: [
        {
          q: "Free、Premium 与 Premium Pro 有何区别？",
          a: "Free 支持最多 3 名学生、学生档案、课表、日历笔记、基础财务与公开名片页。Premium 扩展至 7 名学生并解锁自动标记付款。Premium Pro 解锁无限学生、每日收入图表、日程按小时负载热力图、学生付款历史、财务报表及 CSV/HTML 导出与提醒功能。",
        },
        {
          q: "套餐到期或降级后会怎样？",
          a: "超出额度的学生卡片不会被删除，而是保持锁定状态；财务、统计和作业仅计入当前套餐上限内的学生。目前切换套餐不会实际扣费；Pro 提醒在应用打开时运行。",
        },
      ],
    },
  ],
  fr: [
    {
      title: "Premiers pas",
      items: [
        {
          q: "Comment démarrer avec Digital Tutor ?",
          a: "Après l’inscription et la configuration rapide du profil, ajoutez un élève dans Élèves avec son nom, sa matière ou niveau, son tarif, son heure et ses jours de cours. Les cours réguliers apparaissent aussitôt dans Tableau de bord, Emploi du temps et Finances.",
        },
        {
          q: "Quelles matières sont prises en charge ?",
          a: "Toutes les matières de cours particuliers : langues, maths, musique, code, préparation aux examens, etc. Vous définissez librement la matière, le tarif et les jours.",
        },
      ],
    },
    {
      title: "Élèves, cours et devoirs",
      items: [
        {
          q: "Comment modifier un élève, reporter ou annuler un cours ?",
          a: "Cliquez sur Modifier sur la fiche élève pour changer les contacts, le tarif ou les jours. Dans le Tableau de bord, chaque cours du jour propose des boutons rapides pour donner un devoir, reporter à une autre date/heure ou annuler la séance du jour.",
        },
        {
          q: "Où sont enregistrés les supports et devoirs ?",
          a: "Les supports et liens sont dans la fiche de l’élève. Les devoirs sont regroupés sur la page Élèves avec leur date et statut de remise.",
        },
      ],
    },
    {
      title: "Finances, paiements et historique",
      items: [
        {
          q: "Comment enregistrer un paiement, voir la dette ou corriger un montant ?",
          a: "Dans Finances, chaque carte affiche 3 colonnes : Prévu, Payé et Dette. Saisissez le montant directement (ou utilisez 50 % / 100 %) et validez. En cas d’erreur, cliquez sur Effacer le paiement pour remettre le cycle à zéro et ressaisir la bonne somme. Les retards impayés apparaissent en rouge.",
        },
        {
          q: "La suppression dans l’Historique efface-t-elle le statut payé ?",
          a: "L’Historique (Premium Pro) regroupe les paiements d’un élève avec filtre par période. Vous pouvez modifier ou supprimer une ligne du journal : supprimer une ligne ou vider l’historique ne retire que l’entrée du journal et conserve le statut de paiement actuel.",
        },
      ],
    },
    {
      title: "Rapports, export et emploi du temps",
      items: [
        {
          q: "Comment fonctionnent les rapports et la langue de l’export HTML ?",
          a: "Finances → Rapport (Premium Pro) récapitule cours donnés, revenus confirmés, paiements reçus et solde sur la semaine, le mois ou une période personnalisée, avec export CSV (Excel) et HTML. L’export HTML utilise la langue choisie dans vos paramètres d’application.",
        },
        {
          q: "À quoi sert la Charge horaire et quelle différence entre Planning et Calendrier ?",
          a: "L’Emploi du temps affiche les cours réguliers et reportés par semaine/mois, ainsi que la carte thermique de Charge horaire (Premium Pro). Le Calendrier permet de noter des rappels datés et d’exporter vos cours en .ics ou vers Google Agenda.",
        },
      ],
    },
    {
      title: "Langue, profil et sauvegarde",
      items: [
        {
          q: "Dans quelle langue démarre un nouveau compte ?",
          a: "Tout nouveau compte démarre par défaut en anglais (EN). Vous pouvez passer à l’une des 7 langues (EN, RU, UK, ZH, FR, ES, DE) à tout moment dans Paramètres ou sur l’accueil ; votre choix est conservé pour ce compte.",
        },
        {
          q: "Où sont stockées mes données ?",
          a: "Chaque compte possède un identifiant à 6 chiffres et un espace strictement isolé (élèves, paiements, notes, paramètres, abonnement). Les données se synchronisent avec la base cloud lorsqu’elle est configurée et restent enregistrées localement dans votre navigateur en mode autonome ; les exports CSV/HTML et .ics servent de sauvegarde à tout moment.",
        },
      ],
    },
    {
      title: "Forfaits et rappels",
      items: [
        {
          q: "Quelle différence entre Free, Premium et Premium Pro ?",
          a: "Free : jusqu’à 3 élèves, fiches, planning, calendrier, suivi de base et profil public. Premium : jusqu’à 7 élèves et marquage automatique dans Finances. Premium Pro : élèves illimités, analyses quotidiennes, Charge horaire, Historique des paiements par élève, Rapport financier avec export CSV/HTML et rappels.",
        },
        {
          q: "Que se passe-t-il en fin d’abonnement ou après une baisse de forfait ?",
          a: "Les fiches excédentaires ne sont pas supprimées : elles restent verrouillées, tandis que Finances et devoirs s’appliquent dans la limite du forfait actif. Le choix de forfait ne débite aucun paiement ; les rappels Pro fonctionnent lorsque l’app est ouverte.",
        },
      ],
    },
  ],
  es: [
    {
      title: "Primeros pasos",
      items: [
        {
          q: "¿Cómo empezar en Digital Tutor?",
          a: "Tras registrarte y completar tu perfil básico, añade un alumno en Alumnos con su nombre, materia o nivel, tarifa, hora y días semanales. Las clases regulares aparecerán al instante en Panel, Horario y Finanzas.",
        },
        {
          q: "¿Qué materias admite?",
          a: "Cualquier clase particular: idiomas, matemáticas, música, programación o preparación de exámenes. Tú defines la materia, el precio y los días.",
        },
      ],
    },
    {
      title: "Alumnos, clases y tareas",
      items: [
        {
          q: "¿Cómo editar un alumno, reprogramar o cancelar una clase?",
          a: "Pulsa Editar en la ficha para cambiar contactos, precio o días. En el Panel, cada clase de hoy ofrece acciones rápidas para asignar tarea, reprogramar fecha/hora o cancelar esa sesión puntual sin alterar el horario semanal.",
        },
        {
          q: "¿Dónde se guardan materiales y tareas?",
          a: "Los materiales y enlaces van en la ficha del alumno. Las tareas se gestionan en su sección dentro de Alumnos con fecha y estado de entrega.",
        },
      ],
    },
    {
      title: "Finanzas, pagos e historial",
      items: [
        {
          q: "¿Cómo registrar un pago, ver deudas o corregir un importe?",
          a: "Cada tarjeta en Finanzas muestra 3 columnas: Plan, Pagado y Deuda. Escribe el importe directamente (o usa 50% / 100%) y guarda. Si te equivocas, pulsa Quitar pago para reiniciar el ciclo actual y volver a registrarlo. Las deudas vencidas se resaltan en rojo.",
        },
        {
          q: "¿Si borro una fila en Historial se pierde el estado de pago?",
          a: "El Historial (Premium Pro) muestra todos los pagos del alumno con filtro por período, edición rápida y borrado. Eliminar una fila o vaciar el historial solo limpia ese registro de la lista y mantiene intacto el estado de pago actual.",
        },
      ],
    },
    {
      title: "Informes, exportación y horario",
      items: [
        {
          q: "¿Cómo funcionan los informes y el idioma del HTML exportado?",
          a: "En Finanzas → Informe (Premium Pro) puedes revisar clases impartidas, ingresos confirmados, cobros y saldo por semana, mes o rango personalizado, además de exportar a CSV (Excel) y HTML. El informe HTML usa el idioma configurado en tu aplicación.",
        },
        {
          q: "¿Qué es Carga por horas y qué diferencia hay con Calendario?",
          a: "Horario muestra las clases regulares y reprogramadas por semana o mes e incluye el mapa de calor Carga por horas en Premium Pro. Calendario sirve para notas por fecha y exportación a .ics o Google Calendar.",
        },
      ],
    },
    {
      title: "Idioma, perfil y almacenamiento",
      items: [
        {
          q: "¿En qué idioma empieza una cuenta nueva?",
          a: "Toda cuenta nueva comienza por defecto en inglés (EN). Puedes elegir cualquiera de los 7 idiomas (EN, RU, UK, ZH, FR, ES, DE) en Ajustes o en la portada, y se guardará para tu cuenta.",
        },
        {
          q: "¿Dónde se guardan los datos?",
          a: "Cada cuenta tiene su propio ID de perfil de 6 dígitos y almacenamiento aislado (alumnos, pagos, notas, ajustes y plan nunca se mezclan). Los datos se sincronizan en la nube cuando está conectada y se guardan por cuenta en este navegador en modo local; los archivos CSV/HTML e .ics sirven como respaldo.",
        },
      ],
    },
    {
      title: "Planes y recordatorios",
      items: [
        {
          q: "¿Qué diferencia hay entre Free, Premium y Premium Pro?",
          a: "Free: hasta 3 alumnos, fichas, horario, calendario, finanzas básicas y perfil público. Premium: hasta 7 alumnos y marcado automático en Finanzas. Premium Pro: alumnos ilimitados, analíticas diarias, Carga por horas en Horario, Historial por alumno, Informe con exportación CSV/HTML y recordatorios.",
        },
        {
          q: "¿Qué ocurre al vencer o bajar de plan?",
          a: "Las fichas sobrantes no se borran: quedan bloqueadas, mientras Finanzas y tareas muestran solo los alumnos del límite activo. Elegir un plan no realiza cobros; los recordatorios Pro funcionan con la app abierta.",
        },
      ],
    },
  ],
  de: [
    {
      title: "Erste Schritte",
      items: [
        {
          q: "Wie starte ich mit Digital Tutor?",
          a: "Nach der Registrierung und dem kurzen Profil-Setup legen Sie unter Schüler Ihren ersten Schüler mit Name, Fach/Niveau, Preis, Uhrzeit und Wochentagen an. Regelmäßige Stunden erscheinen sofort in Dashboard, Stundenplan und Finanzen.",
        },
        {
          q: "Für welche Fächer eignet sich die App?",
          a: "Für alle Einzelfächer wie Sprachen, Mathematik, Musik, Programmierung oder Prüfungsvorbereitung. Fach, Preis und Wochentage legen Sie frei fest.",
        },
      ],
    },
    {
      title: "Schüler, Stunden & Hausaufgaben",
      items: [
        {
          q: "Wie bearbeite ich Schüler oder verschiebe/storniere eine Stunde?",
          a: "Mit Bearbeiten in der Schülerkarte ändern Sie Kontakte, Preis oder Tage. Im Dashboard hat jede heutige Stunde Schnellaktionen für Hausaufgaben, Terminverschiebung oder Absage nur für diesen einen Termin.",
        },
        {
          q: "Wo werden Materialien und Hausaufgaben gespeichert?",
          a: "Materialien und Links stehen in der Schülerkarte. Hausaufgaben verwalten Sie im eigenen Bereich unter Schüler samt Datum und Abgabestatus.",
        },
      ],
    },
    {
      title: "Finanzen, Zahlungen & Verlauf",
      items: [
        {
          q: "Wie erfasse ich Zahlungen, sehe Schulden oder korrigiere Beträge?",
          a: "Jede Karte unter Finanzen zeigt drei Spalten: Soll, Bezahlt und Offen. Geben Sie den Betrag direkt ein (oder nutzen Sie 50% / 100%) und speichern Sie. Bei einem Tippfehler setzt Zahlung entfernen den aktuellen Zyklus zum Neu-Eintragen zurück. Überfällige Beträge erscheinen rot.",
        },
        {
          q: "Beeinflusst das Löschen im Verlauf den bezahlten Status?",
          a: "Der Zahlungsverlauf (Premium Pro) listet alle Zahlungen je Schüler mit Zeitraumfilter, Direktbearbeitung und Löschung. Das Entfernen oder Leeren im Verlauf löscht nur den Listeneintrag und behält den aktuellen Zahlungsstatus bei.",
        },
      ],
    },
    {
      title: "Berichte, Export & Stundenplan",
      items: [
        {
          q: "Wie funktionieren Finanzberichte und die Sprache beim HTML-Export?",
          a: "Unter Finanzen → Bericht (Premium Pro) sehen Sie gegebene Stunden, bestätigte Einnahmen, Zahlungseingänge und offene Beträge pro Woche, Monat oder eigenem Zeitraum samt Export als CSV (Excel) oder HTML. Der HTML-Bericht verwendet genau die in der App gewählte Sprache.",
        },
        {
          q: "Was zeigt «Auslastung nach Uhrzeit» und was ist der Unterschied zum Kalender?",
          a: "Der Stundenplan zeigt regelmäßige und verschobene Stunden für jede Woche oder jeden Monat sowie in Premium Pro die Stunden-Heatmap «Auslastung nach Uhrzeit». Der Kalender dient für Tagesnotizen und .ics- / Google-Kalender-Exporte.",
        },
      ],
    },
    {
      title: "Sprache, Profil & Datenspeicherung",
      items: [
        {
          q: "Mit welcher Sprache startet ein neues Konto?",
          a: "Jedes neu erstellte Konto startet standardmäßig auf Englisch (EN). Sie können jederzeit in den Einstellungen oder auf der Startseite zwischen allen 7 Sprachen (EN, RU, UK, ZH, FR, ES, DE) wechseln; die Auswahl bleibt für Ihr Konto gespeichert.",
        },
        {
          q: "Wo werden meine Daten gespeichert?",
          a: "Jedes Konto erhält eine eigene 6-stellige Profil-ID mit strikt getrennten Daten (Schüler, Zahlungen, Notizen, Einstellungen, Abo). Mit konfigurierter Cloud werden Daten in der Datenbank synchronisiert, im lokalen Modus kontogebunden in diesem Browser gespeichert; CSV-/HTML-Berichte und .ics-Dateien bieten jederzeit lokale Sicherungen.",
        },
      ],
    },
    {
      title: "Tarife & Erinnerungen",
      items: [
        {
          q: "Was unterscheidet Free, Premium und Premium Pro?",
          a: "Free: bis 3 Schüler, Karten, Stundenplan, Kalender, Basis-Finanzen & Profil. Premium: bis 7 Schüler und automatische Zahlungsmarkierung. Premium Pro: unbegrenzte Schüler, Tagesanalysen, Stundenplan-Auslastung nach Uhrzeit, Schüler-Zahlungsverlauf, Finanzbericht mit CSV-/HTML-Export und Erinnerungen.",
        },
        {
          q: "Was passiert beim Ablauf oder Herabstufen eines Tarifs?",
          a: "Überzählige Schülerkarten bleiben gesperrt statt gelöscht zu werden; Finanzen und Hausaufgaben zeigen Schüler innerhalb Ihres aktiven Limits. Die Tarifwahl löst derzeit keine Abbuchung aus; Pro-Erinnerungen laufen bei geöffneter App.",
        },
      ],
    },
  ],
};
