import type { Language } from "./app-settings";

export type LegalDocId = "terms" | "privacy" | "refund";

export type LegalSection = {
  heading: string;
  body: string[];
};

export type LegalDocument = {
  id: LegalDocId;
  title: string;
  description: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
};

export type LegalNavCopy = {
  backHome: string;
  allDocs: string;
  tabTerms: string;
  tabPrivacy: string;
  tabRefund: string;
  supportLabel: string;
  supportBtn: string;
};

const NAV_COPY: Record<Language, LegalNavCopy> = {
  ru: {
    backHome: "На главную",
    allDocs: "Правовая информация",
    tabTerms: "Условия использования",
    tabPrivacy: "Конфиденциальность",
    tabRefund: "Возврат и отмена",
    supportLabel: "Вопросы по данным или оплате?",
    supportBtn: "Написать в поддержку",
  },
  uk: {
    backHome: "На головну",
    allDocs: "Правова інформація",
    tabTerms: "Умови використання",
    tabPrivacy: "Конфіденційність",
    tabRefund: "Повернення та скасування",
    supportLabel: "Питання щодо даних чи оплати?",
    supportBtn: "Написати в підтримку",
  },
  en: {
    backHome: "Back to home",
    allDocs: "Legal & Policies",
    tabTerms: "Terms of Use",
    tabPrivacy: "Privacy Policy",
    tabRefund: "Refund & Cancellation",
    supportLabel: "Questions about data or billing?",
    supportBtn: "Contact support",
  },
  zh: {
    backHome: "返回首页",
    allDocs: "法律与政策",
    tabTerms: "使用条款",
    tabPrivacy: "隐私政策",
    tabRefund: "退款与取消政策",
    supportLabel: "对数据或账单有疑问？",
    supportBtn: "联系支持",
  },
  fr: {
    backHome: "Retour à l'accueil",
    allDocs: "Mentions légales",
    tabTerms: "Conditions d'utilisation",
    tabPrivacy: "Confidentialité",
    tabRefund: "Remboursement et annulation",
    supportLabel: "Des questions sur vos données ou la facturation ?",
    supportBtn: "Contacter le support",
  },
  es: {
    backHome: "Volver al inicio",
    allDocs: "Información legal",
    tabTerms: "Términos de uso",
    tabPrivacy: "Privacidad",
    tabRefund: "Reembolsos y cancelación",
    supportLabel: "¿Preguntas sobre tus datos o pagos?",
    supportBtn: "Contactar soporte",
  },
  de: {
    backHome: "Zur Startseite",
    allDocs: "Rechtliches",
    tabTerms: "Nutzungsbedingungen",
    tabPrivacy: "Datenschutz",
    tabRefund: "Rückerstattung & Kündigung",
    supportLabel: "Fragen zu Daten oder Abrechnung?",
    supportBtn: "Support kontaktieren",
  },
};

const DOCS: Record<Language, Record<LegalDocId, LegalDocument>> = {
  ru: {
    terms: {
      id: "terms",
      title: "Условия использования — Digital Tutor",
      description:
        "Правила использования сервиса Digital Tutor, подписок и ответственности сторон.",
      updated: "Обновлено: 2 декабря 2026 г.",
      intro:
        "Настоящие Условия использования регулируют доступ к веб-приложению и мобильным версиям Digital Tutor для частных репетиторов и преподавателей.",
      sections: [
        {
          heading: "1. Назначение сервиса",
          body: [
            "Digital Tutor предоставляет рабочее пространство для учёта учеников, расписания занятий, домашних заданий, календаря заметок и финансовой статистики преподавателя.",
            "Регистрируясь в приложении, вы подтверждаете, что используете сервис законно и самостоятельно отвечаете за точность вносимых данных о занятиях и расчётах.",
          ],
        },
        {
          heading: "2. Аккаунт и безопасность",
          body: [
            "Вы обязаны хранить пароль от аккаунта в секрете и не передавать доступ третьим лицам. Для каждого репетитора формируется уникальный ID профиля.",
            "Администрация оставляет за собой право ограничить доступ к аккаунту с указанием причины при нарушении настоящих Условий, спаме или попытке вмешательства в работу сервиса.",
          ],
        },
        {
          heading: "3. Тарифы и оплата подписок",
          body: [
            "Сервис предлагает бесплатный тариф Free (до 3 активных учеников) и платные тарифы Premium и Premium Pro с расширенными лимитами и аналитикой.",
            "При подключении онлайн-оплаты на сайте платежи обрабатываются нашим платёжным партнёром и официальным продавцом (Merchant of Record) — компанией Paddle (paddle.com), либо магазином приложений Google Play при оформлении в Android-приложении.",
          ],
        },
        {
          heading: "4. Интеллектуальная собственность и данные",
          body: [
            "Все загруженные вами учебные материалы, списки учеников и финансовые записи принадлежат вам. Вы можете в любой момент экспортировать отчёты или удалить аккаунт целиком.",
          ],
        },
      ],
    },
    privacy: {
      id: "privacy",
      title: "Политика конфиденциальности — Digital Tutor",
      description: "Какие данные собирает Digital Tutor, как они хранятся и как удалить аккаунт.",
      updated: "Обновлено: 2 декабря 2026 г.",
      intro:
        "Digital Tutor уважает конфиденциальность преподавателей и их учеников. На этой странице описано, какие данные обрабатываются при работе с приложением.",
      sections: [
        {
          heading: "1. Какие данные мы храним",
          body: [
            "Данные аккаунта: адрес электронной почты, идентификатор профиля, имя, предмет, город, телефон и настройки интерфейса (язык, тема, валюта).",
            "Рабочие записи репетитора: карточки учеников, расписание, домашние задания, заметки календаря и записи об оплатах уроков. Данные изолированы по владельцу аккаунта.",
            "Файлы учебников, добавляемые к карточкам учеников, хранятся локально на вашем устройстве (IndexedDB) и синхронизируются только в пределах допустимого лимита профиля.",
          ],
        },
        {
          heading: "2. Как используются данные",
          body: [
            "Данные применяются исключительно для работы функций сервиса: синхронизации между устройствами, отображения расписания, расчёта финансов и уведомлений о занятиях.",
            "Мы не продаём ваши данные и контакты третьим лицам и не используем списки учеников в рекламных целях.",
          ],
        },
        {
          heading: "3. Платёжные данные",
          body: [
            "Номера банковских карт не хранятся на серверах Digital Tutor. Обработка платежей и выставление счетов выполняются сертифицированными платёжными провайдерами (Paddle или Google Play).",
          ],
        },
        {
          heading: "4. Удаление аккаунта и данных",
          body: [
            "Вы можете навсегда удалить свой аккаунт и все связанные с ним данные в любое время: откройте раздел «Настройки» → «Удалить аккаунт» и подтвердите действие.",
            "После подтверждения учётная запись, профиль, облачные записи и локальный кэш браузера удаляются без возможности восстановления.",
          ],
        },
      ],
    },
    refund: {
      id: "refund",
      title: "Политика отмены и возврата средств — Digital Tutor",
      description: "Условия отмены подписки и возврата платежей в Digital Tutor.",
      updated: "Обновлено: 2 декабря 2026 г.",
      intro:
        "Мы стремимся к прозрачным условиям продления и возврата средств по всем платным тарифам Digital Tutor.",
      sections: [
        {
          heading: "1. Отмена подписки",
          body: [
            "Вы можете отменить подписку в любой момент до даты следующего продления через экран «Premium» в приложении, через письмо-квитанцию Paddle или в подписках Google Play.",
            "После отмены оплаченный период продолжает действовать до конца оплаченного срока, а последующие списания прекращаются.",
          ],
        },
        {
          heading: "2. Условия возврата средств",
          body: [
            "Если подписка была оформлена или продлена по ошибке либо возникла техническая проблема с доступом к функциям тарифа, вы можете запросить полный возврат в течение 14 календарных дней с момента списания.",
            "Платежи, проведённые через Paddle, возвращаются по правилам Paddle Buyer Terms на тот же способ оплаты в течение 3–10 рабочих дней.",
          ],
        },
        {
          heading: "3. Как оформить запрос",
          body: [
            "Для оформления возврата напишите в поддержку Digital Tutor с указанием адреса электронной почты аккаунта, ID профиля или номера транзакции.",
          ],
        },
      ],
    },
  },
  uk: {
    terms: {
      id: "terms",
      title: "Умови використання — Digital Tutor",
      description: "Правила користування сервісом Digital Tutor, підписками та відповідальністю.",
      updated: "Оновлено: 2 грудня 2026 р.",
      intro:
        "Ці Умови використання регулюють доступ до вебзастосунку та мобільних версій Digital Tutor для приватних репетиторів і викладачів.",
      sections: [
        {
          heading: "1. Призначення сервісу",
          body: [
            "Digital Tutor надає робочий простір для обліку учнів, розкладу занять, домашніх завдань, календаря нотаток і фінансової статистики репетитора.",
            "Реєструючись у застосунку, ви підтверджуєте законне використання сервісу та самостійно відповідаєте за точність внесених записів.",
          ],
        },
        {
          heading: "2. Акаунт і безпека",
          body: [
            "Ви зобов'язані зберігати пароль у таємниці й не передавати доступ третім особам. Для кожного акаунта формується унікальний ID профілю.",
            "Адміністрація може обмежити доступ до акаунта із зазначенням причини в разі порушення цих Умов, спаму або спроб втручання в роботу сервісу.",
          ],
        },
        {
          heading: "3. Тарифи та оплата підписок",
          body: [
            "Доступні безкоштовний тариф Free (до 3 активних учнів) і платні тарифи Premium та Premium Pro з розширеними лімітами та аналітикою.",
            "Під час підключення онлайн-оплати на сайті платежі обробляються нашим платіжним партнером (Merchant of Record) Paddle (paddle.com), або через Google Play у версії для Android.",
          ],
        },
        {
          heading: "4. Власність на дані",
          body: [
            "Усі завантажені матеріали, списки учнів і фінансові записи належать вам. Ви можете будь-коли експортувати звіти або повністю видалити акаунт.",
          ],
        },
      ],
    },
    privacy: {
      id: "privacy",
      title: "Політика конфіденційності — Digital Tutor",
      description: "Які дані збирає Digital Tutor, як вони зберігаються та як видалити акаунт.",
      updated: "Оновлено: 2 грудня 2026 р.",
      intro:
        "Digital Tutor поважає конфіденційність викладачів і їхніх учнів. Нижче описано, які дані обробляються під час користування сервісом.",
      sections: [
        {
          heading: "1. Які дані ми зберігаємо",
          body: [
            "Дані акаунта: електронна пошта, ID профілю, ім'я, предмет, місто, телефон і налаштування інтерфейсу (мова, тема, валюта).",
            "Робочі записи викладача: картки учнів, розклад, домашні завдання, нотатки календаря та записи про оплати уроків. Дані ізольовані за власником акаунта.",
            "Файли підручників зберігаються локально на вашому пристрої (IndexedDB) та синхронізуються лише в межах дозволеного обсягу профілю.",
          ],
        },
        {
          heading: "2. Використання даних",
          body: [
            "Дані використовуються виключно для роботи функцій сервісу: синхронізації між пристроями, розкладу, фінансового обліку й нагадувань.",
            "Ми не продаємо дані третім особам і не використовуємо списки учнів для реклами.",
          ],
        },
        {
          heading: "3. Платіжна інформація",
          body: [
            "Реквізити банківських карток не зберігаються на серверах Digital Tutor. Оплати обробляють сертифіковані платіжні провайдери (Paddle або Google Play).",
          ],
        },
        {
          heading: "4. Видалення акаунта та даних",
          body: [
            "Ви можете назавжди видалити акаунт і всі пов'язані дані в будь-який момент: відкрийте «Налаштування» → «Видалити акаунт» і підтвердьте дію.",
            "Після підтвердження обліковий запис, профіль, хмарні записи та локальний кеш браузера видаляються безповоротно.",
          ],
        },
      ],
    },
    refund: {
      id: "refund",
      title: "Політика скасування та повернення коштів — Digital Tutor",
      description: "Правила скасування підписки та повернення платежів у Digital Tutor.",
      updated: "Оновлено: 2 грудня 2026 р.",
      intro:
        "Ми забезпечуємо прозорі умови скасування підписки й повернення коштів для всіх платних тарифів Digital Tutor.",
      sections: [
        {
          heading: "1. Скасування підписки",
          body: [
            "Ви можете скасувати підписку будь-коли до дати наступного подовження на екрані «Premium», за посиланням у квитанції Paddle або в підписках Google Play.",
            "Після скасування доступ до оплаченого тарифу зберігається до кінця оплаченого періоду, а подальші списання зупиняються.",
          ],
        },
        {
          heading: "2. Повернення коштів",
          body: [
            "Якщо підписка була оформлена чи подовжена помилково або виникла технічна проблема з доступом, ви можете подати запит на повне повернення протягом 14 календарних днів з моменту оплати.",
            "Оплати через Paddle повертаються згідно з Paddle Buyer Terms на початковий спосіб оплати протягом 3–10 робочих днів.",
          ],
        },
        {
          heading: "3. Подання запиту",
          body: [
            "Щоб оформити повернення, зверніться до підтримки Digital Tutor та вкажіть email акаунта, ID профілю або номер транзакції.",
          ],
        },
      ],
    },
  },
  en: {
    terms: {
      id: "terms",
      title: "Terms of Use — Digital Tutor",
      description: "Terms of service, subscription billing, and account rules for Digital Tutor.",
      updated: "Last updated: December 2, 2026",
      intro:
        "These Terms of Use govern your access to and use of the Digital Tutor web and mobile workspace for independent tutors and educators.",
      sections: [
        {
          heading: "1. Service Scope",
          body: [
            "Digital Tutor provides tools for managing student records, lesson schedules, homework assignments, calendar notes, and tutoring finance tracking.",
            "By creating an account, you agree to use the platform lawfully and take responsibility for the accuracy of the teaching records you store.",
          ],
        },
        {
          heading: "2. Accounts & Acceptable Use",
          body: [
            "You are responsible for safeguarding your account credentials. Each account receives a unique 6-digit profile ID for support and administration.",
            "We may suspend accounts that abuse the platform, engage in spam, or attempt unauthorized access, with the reason displayed to the account holder.",
          ],
        },
        {
          heading: "3. Subscriptions & Merchant of Record",
          body: [
            "Digital Tutor offers a Free plan (up to 3 active students) and paid Premium / Premium Pro plans with higher limits and analytics.",
            "When online checkout is enabled on the website, orders and tax compliance are processed by our Merchant of Record, Paddle (paddle.com), or by Google Play Billing inside the Android app.",
          ],
        },
        {
          heading: "4. Content Ownership",
          body: [
            "You retain full ownership of your student records, notes, schedules, and uploaded study materials. You can export reports or delete your account at any time.",
          ],
        },
      ],
    },
    privacy: {
      id: "privacy",
      title: "Privacy Policy — Digital Tutor",
      description:
        "How Digital Tutor collects, secures, and deletes account and student workspace data.",
      updated: "Last updated: December 2, 2026",
      intro:
        "Digital Tutor respects the privacy of tutors and their students. This policy explains what data we process and how you stay in control.",
      sections: [
        {
          heading: "1. Data We Collect",
          body: [
            "Account & profile data: email address, profile ID, name, subject, city, phone number, and UI preferences (language, theme, currency).",
            "Workspace records: student cards, lesson schedules, homework status, calendar notes, and payment records—strictly isolated per account owner.",
            "Study files attached to student cards are stored locally on your device (IndexedDB) with limited cloud metadata sync where permitted.",
          ],
        },
        {
          heading: "2. How We Use Data",
          body: [
            "Information is used solely to operate your workspace: multi-device cloud synchronization, schedule management, financial calculations, and lesson reminders.",
            "We never sell personal data or student lists to third parties or advertisers.",
          ],
        },
        {
          heading: "3. Payment Processing",
          body: [
            "Digital Tutor never stores payment card numbers. Subscriptions and invoices are handled directly by PCI-compliant providers such as Paddle or Google Play.",
          ],
        },
        {
          heading: "4. Account & Data Deletion",
          body: [
            "You can permanently delete your account and all associated data anytime in the app under Settings → Delete account.",
            "Confirming deletion removes your authentication record, profile, cloud workspace data, directory entry, and local browser caches.",
          ],
        },
      ],
    },
    refund: {
      id: "refund",
      title: "Refund & Cancellation Policy — Digital Tutor",
      description: "Subscription cancellation and 14-day refund terms for Digital Tutor plans.",
      updated: "Last updated: December 2, 2026",
      intro:
        "Digital Tutor maintains clear cancellation and refund terms across all paid subscription plans.",
      sections: [
        {
          heading: "1. Cancelling Your Subscription",
          body: [
            "You may cancel auto-renewal at any time before the next billing date from the Premium page in Digital Tutor, via the link in your Paddle receipt, or through Google Play Subscriptions.",
            "Your paid features remain active until the end of the current billing period with no further charges.",
          ],
        },
        {
          heading: "2. 14-Day Refund Eligibility",
          body: [
            "If you were charged in error, renewed unintentionally, or experienced a technical issue preventing access to paid features, you can request a full refund within 14 calendar days of the transaction.",
            "Web checkouts processed through Paddle are refunded back to your original payment method in accordance with Paddle Buyer Terms (typically 3–10 business days).",
          ],
        },
        {
          heading: "3. Requesting a Refund",
          body: [
            "To request a refund, contact Digital Tutor support with your account email, profile ID, or Paddle transaction reference.",
          ],
        },
      ],
    },
  },
  zh: {
    terms: {
      id: "terms",
      title: "使用条款 — Digital Tutor",
      description: "Digital Tutor 教师工作区的使用条款、订阅规则与责任说明。",
      updated: "更新日期：2026年12月2日",
      intro: "本使用条款适用于私人导师和教师访问及使用 Digital Tutor 网页版和移动端应用。",
      sections: [
        {
          heading: "1. 服务范围",
          body: [
            "Digital Tutor 为教师提供学生档案、课程表、课后作业、日历笔记及财务统计管理工具。",
            "注册账号即表示您同意依法使用本服务，并对所录入的教学及收款记录准确性负责。",
          ],
        },
        {
          heading: "2. 账号安全与规范",
          body: [
            "请妥善保管您的登录凭据。每位注册用户都会获得唯一的 6 位数字档案 ID。",
            "如发现滥用服务、垃圾信息或未授权访问行为，管理员有权限制账号并在登录页显示具体原因。",
          ],
        },
        {
          heading: "3. 订阅套餐与收款方",
          body: [
            "平台提供 Free 免费版（最多 3 名在读学生）及 Premium / Premium Pro 付费订阅套餐。",
            "开通网页在线支付后，订单结算与税务合规由官方经销平台 Paddle（paddle.com）作为 Merchant of Record 处理；Android 应用内购买由 Google Play 处理。",
          ],
        },
        {
          heading: "4. 数据归属",
          body: [
            "您上传的所有学习资料、学生名单和财务记录均归您所有，可随时导出报表或永久注销账号。",
          ],
        },
      ],
    },
    privacy: {
      id: "privacy",
      title: "隐私政策 — Digital Tutor",
      description: "Digital Tutor 如何收集、保护与删除您的账号和教学数据。",
      updated: "更新日期：2026年12月2日",
      intro: "Digital Tutor 高度重视教师及学生的隐私安全，以下说明我们如何处理相关数据。",
      sections: [
        {
          heading: "1. 我们收集的信息",
          body: [
            "账号信息：电子邮箱、档案 ID、姓名、教授科目、城市、联系电话及界面偏好（语言、主题、货币）。",
            "教学工作区数据：学生档案、课表、作业状态、日历笔记及付款记录，所有数据均按账号所有者严格隔离。",
            "附加在学生档案上的教材文件保存在您的本地设备（IndexedDB）中，并仅在允许范围内同步。",
          ],
        },
        {
          heading: "2. 数据用途",
          body: [
            "数据仅用于实现核心功能：多设备云同步、日程管理、财务计算和课程提醒。",
            "我们绝不会向任何第三方或广告商出售您的个人或学生数据。",
          ],
        },
        {
          heading: "3. 支付安全",
          body: [
            "Digital Tutor 服务器不存储任何银行卡信息。所有支付均由符合 PCI 标准的 Paddle 或 Google Play 直接处理。",
          ],
        },
        {
          heading: "4. 删除账号与数据",
          body: [
            "您可以随时在应用内“设置”→“删除账号”中永久删除您的账号及全部关联数据。",
            "确认删除后，系统将不可逆地清除登录凭据、个人资料、云端工作区数据及浏览器本地缓存。",
          ],
        },
      ],
    },
    refund: {
      id: "refund",
      title: "退款与取消政策 — Digital Tutor",
      description: "Digital Tutor 付费订阅取消自动续费与 14 天退款政策。",
      updated: "更新日期：2026年12月2日",
      intro: "Digital Tutor 对所有付费订阅方案提供清晰透明的取消与退款条款。",
      sections: [
        {
          heading: "1. 取消订阅",
          body: [
            "您可在下一个扣费日前随时在应用的 Premium 页面、Paddle 电子收据链接或 Google Play 订阅管理中取消自动续费。",
            "取消后，当前计费周期内的已购权益仍将保留至周期结束，之后不再扣费。",
          ],
        },
        {
          heading: "2. 14 天退款说明",
          body: [
            "如因误购、意外自动续费或技术故障导致无法正常使用付费功能，您可在付款后 14 个自然日内申请全额退款。",
            "通过 Paddle 支付的订单将依据 Paddle 买家条款原路退回（通常 3–10 个工作日到账）。",
          ],
        },
        {
          heading: "3. 如何申请",
          body: ["申请退款请联系 Digital Tutor 支持团队，并提供注册邮箱、档案 ID 或交易单号。"],
        },
      ],
    },
  },
  fr: {
    terms: {
      id: "terms",
      title: "Conditions d'utilisation — Digital Tutor",
      description:
        "Règles d'utilisation, abonnements et responsabilités pour la plateforme Digital Tutor.",
      updated: "Mise à jour : 2 décembre 2026",
      intro:
        "Les présentes Conditions d'utilisation régissent l'accès et l'utilisation de l'espace Digital Tutor destiné aux professeurs particuliers.",
      sections: [
        {
          heading: "1. Objet du service",
          body: [
            "Digital Tutor fournit des outils de gestion des fiches élèves, de planification de cours, de devoirs, de notes de calendrier et de suivi financier.",
            "En créant un compte, vous vous engagez à utiliser la plateforme de manière licite et restez responsable de l'exactitude de vos données.",
          ],
        },
        {
          heading: "2. Compte et sécurité",
          body: [
            "Vous êtes responsable de la confidentialité de vos identifiants. Chaque compte dispose d'un identifiant de profil unique à 6 chiffres.",
            "Nous pouvons suspendre un compte en cas d'abus ou de violation des conditions, avec affichage explicite du motif à l'utilisateur.",
          ],
        },
        {
          heading: "3. Abonnements et facturation",
          body: [
            "Le service propose un forfait Free gratuit (jusqu'à 3 élèves) ainsi que des forfaits payants Premium et Premium Pro.",
            "Lors de l'activation du paiement en ligne, les commandes web sont traitées par notre revendeur officiel (Merchant of Record) Paddle (paddle.com), ou par Google Play dans l'application Android.",
          ],
        },
        {
          heading: "4. Propriété des contenus",
          body: [
            "Vous conservez l'entière propriété de vos fiches élèves, notes et supports pédagogiques. Vous pouvez exporter vos rapports ou supprimer votre compte à tout moment.",
          ],
        },
      ],
    },
    privacy: {
      id: "privacy",
      title: "Politique de confidentialité — Digital Tutor",
      description: "Comment Digital Tutor collecte, protège et supprime les données des comptes.",
      updated: "Mise à jour : 2 décembre 2026",
      intro:
        "Digital Tutor respecte la vie privée des enseignants et de leurs élèves. Cette politique décrit le traitement de vos données.",
      sections: [
        {
          heading: "1. Données collectées",
          body: [
            "Données de compte : adresse e-mail, identifiant de profil, nom, matière, ville, téléphone et préférences (langue, thème, devise).",
            "Données de travail : fiches élèves, emplois du temps, devoirs, notes et paiements enregistrés, strictement isolés par compte.",
            "Les fichiers de cours ajoutés aux fiches élèves sont stockés localement sur votre appareil (IndexedDB).",
          ],
        },
        {
          heading: "2. Utilisation des données",
          body: [
            "Les données servent exclusivement au fonctionnement du service : synchronisation multi-appareils, planning, calculs financiers et rappels.",
            "Nous ne vendons jamais vos données à des tiers.",
          ],
        },
        {
          heading: "3. Paiements",
          body: [
            "Aucune donnée de carte bancaire n'est stockée sur nos serveurs. Les paiements sont sécurisés par Paddle ou Google Play.",
          ],
        },
        {
          heading: "4. Suppression du compte",
          body: [
            "Vous pouvez supprimer définitivement votre compte et toutes vos données à tout moment depuis Paramètres → Supprimer le compte.",
            "Cette action efface le compte d'authentification, le profil, les données cloud et les caches locaux.",
          ],
        },
      ],
    },
    refund: {
      id: "refund",
      title: "Politique de remboursement et d'annulation — Digital Tutor",
      description: "Conditions d'annulation et de remboursement sous 14 jours pour Digital Tutor.",
      updated: "Mise à jour : 2 décembre 2026",
      intro:
        "Digital Tutor applique des règles transparentes d'annulation et de remboursement sur l'ensemble des forfaits payants.",
      sections: [
        {
          heading: "1. Annulation d'abonnement",
          body: [
            "Vous pouvez annuler le renouvellement automatique à tout moment avant la prochaine échéance depuis la page Premium, via votre reçu Paddle ou dans Google Play.",
            "Vos avantages restent actifs jusqu'à la fin de la période déjà payée.",
          ],
        },
        {
          heading: "2. Délai de remboursement de 14 jours",
          body: [
            "En cas de facturation par erreur ou de dysfonctionnement technique empêchant l'accès aux options payantes, vous pouvez demander un remboursement intégral dans les 14 jours suivant le paiement.",
            "Les paiements effectués via Paddle sont remboursés sur le moyen de paiement d'origine selon les conditions Paddle (3 à 10 jours ouvrés).",
          ],
        },
        {
          heading: "3. Contact",
          body: [
            "Pour toute demande, contactez le support avec l'e-mail du compte, votre ID de profil ou la référence de transaction.",
          ],
        },
      ],
    },
  },
  es: {
    terms: {
      id: "terms",
      title: "Términos de uso — Digital Tutor",
      description: "Condiciones de servicio, suscripciones y uso de Digital Tutor.",
      updated: "Actualizado: 2 de diciembre de 2026",
      intro:
        "Estos Términos de uso regulan el acceso y el uso de la aplicación web y móvil Digital Tutor para profesores particulares.",
      sections: [
        {
          heading: "1. Alcance del servicio",
          body: [
            "Digital Tutor ofrece herramientas para gestionar alumnos, horarios de clases, tareas, calendario con notas e ingresos de tutorías.",
            "Al registrarte, aceptas usar el servicio de forma lícita y eres responsable de la exactitud de los datos ingresados.",
          ],
        },
        {
          heading: "2. Cuenta y seguridad",
          body: [
            "Debes mantener tus credenciales en privado. Cada cuenta recibe un identificador único de 6 dígitos.",
            "Podemos suspender cuentas en caso de abuso o incumplimiento, mostrando el motivo correspondiente.",
          ],
        },
        {
          heading: "3. Suscripciones y facturación",
          body: [
            "El servicio incluye un plan Free gratuito (hasta 3 alumnos) y planes de pago Premium y Premium Pro.",
            "Cuando se habilita el pago en línea, las transacciones web son procesadas por Paddle (paddle.com) como Merchant of Record, o mediante Google Play en Android.",
          ],
        },
        {
          heading: "4. Propiedad de tus datos",
          body: [
            "Conservas la propiedad total de tus fichas, horarios y archivos. Puedes exportar informes o eliminar tu cuenta en cualquier momento.",
          ],
        },
      ],
    },
    privacy: {
      id: "privacy",
      title: "Política de privacidad — Digital Tutor",
      description: "Cómo Digital Tutor recopila, protege y elimina los datos de la cuenta.",
      updated: "Actualizado: 2 de diciembre de 2026",
      intro:
        "Digital Tutor respeta la privacidad de los profesores y sus alumnos. Aquí se detalla el tratamiento de la información.",
      sections: [
        {
          heading: "1. Datos que recopilamos",
          body: [
            "Datos de cuenta: correo electrónico, ID de perfil, nombre, materia, ciudad, teléfono y preferencias (idioma, tema, moneda).",
            "Datos del espacio de trabajo: fichas de alumnos, horarios, tareas, notas del calendario y registros de pago aislados por cuenta.",
            "Los archivos adjuntos de estudio se almacenan localmente en tu dispositivo (IndexedDB).",
          ],
        },
        {
          heading: "2. Uso de la información",
          body: [
            "Los datos se usan únicamente para ofrecer sincronización entre dispositivos, agenda, finanzas y recordatorios.",
            "Nunca vendemos información personal ni listas de alumnos a terceros.",
          ],
        },
        {
          heading: "3. Pagos",
          body: [
            "Digital Tutor no almacena datos de tarjetas bancarias. Los cobros se procesan de forma segura a través de Paddle o Google Play.",
          ],
        },
        {
          heading: "4. Eliminación de cuenta y datos",
          body: [
            "Puedes eliminar permanentemente tu cuenta y todos tus datos en cualquier momento desde Configuración → Eliminar cuenta.",
            "Al confirmar, se borran tus credenciales, perfil, datos en la nube y caché local del navegador.",
          ],
        },
      ],
    },
    refund: {
      id: "refund",
      title: "Política de reembolsos y cancelación — Digital Tutor",
      description: "Reglas de cancelación de suscripción y reembolso de 14 días en Digital Tutor.",
      updated: "Actualizado: 2 de diciembre de 2026",
      intro:
        "Digital Tutor mantiene reglas claras de cancelación y reembolso para todos los planes de pago.",
      sections: [
        {
          heading: "1. Cancelar suscripción",
          body: [
            "Puedes cancelar la renovación automática en cualquier momento antes de la fecha de cobro desde la página Premium, el recibo de Paddle o Google Play.",
            "Mantendrás acceso hasta el final del período ya abonado sin cobros futuros.",
          ],
        },
        {
          heading: "2. Reembolsos en 14 días",
          body: [
            "Si se realizó un cobro por error o hubo un fallo técnico que impidió el acceso, puedes solicitar un reembolso completo dentro de los 14 días naturales posteriores al pago.",
            "Los pagos mediante Paddle se devuelven al método original conforme a los términos de Paddle (3–10 días hábiles).",
          ],
        },
        {
          heading: "3. Cómo solicitarlo",
          body: [
            "Escríbenos a soporte indicando el correo de tu cuenta, ID de perfil o número de transacción.",
          ],
        },
      ],
    },
  },
  de: {
    terms: {
      id: "terms",
      title: "Nutzungsbedingungen — Digital Tutor",
      description: "Nutzungsbedingungen, Abonnements und Richtlinien für Digital Tutor.",
      updated: "Aktualisiert: 2. Dezember 2026",
      intro:
        "Diese Nutzungsbedingungen regeln den Zugang und die Verwendung der Web- und Mobile-Anwendung Digital Tutor für Nachhilfelehrkräfte.",
      sections: [
        {
          heading: "1. Leistungsumfang",
          body: [
            "Digital Tutor bietet Werkzeuge zur Verwaltung von Schülerdaten, Stundenplänen, Hausaufgaben, Kalendernotizen und Honorarabrechnungen.",
            "Mit der Registrierung verpflichten Sie sich zur rechtmäßigen Nutzung und tragen die Verantwortung für die Richtigkeit Ihrer Einträge.",
          ],
        },
        {
          heading: "2. Konto und Sicherheit",
          body: [
            "Sie sind für den Schutz Ihrer Zugangsdaten verantwortlich. Jedes Konto erhält eine eindeutige 6-stellige Profil-ID.",
            "Bei Missbrauch oder Verstößen gegen diese Bedingungen können Konten unter Angabe des Grundes gesperrt werden.",
          ],
        },
        {
          heading: "3. Tarife und Abrechnung",
          body: [
            "Verfügbar sind der kostenlose Free-Tarif (bis zu 3 Schüler) sowie kostenpflichtige Premium- und Premium-Pro-Tarife.",
            "Bei aktivierter Online-Zahlung erfolgt die Abwicklung über unseren Merchant of Record Paddle (paddle.com) oder in der Android-App über Google Play.",
          ],
        },
        {
          heading: "4. Eigentum an Daten",
          body: [
            "Alle Schülerkarten, Notizen und Unterlagen bleiben Ihr Eigentum. Sie können jederzeit Berichte exportieren oder Ihr Konto vollständig löschen.",
          ],
        },
      ],
    },
    privacy: {
      id: "privacy",
      title: "Datenschutzerklärung — Digital Tutor",
      description: "Wie Digital Tutor Kontodaten verarbeitet, schützt und löscht.",
      updated: "Aktualisiert: 2. Dezember 2026",
      intro:
        "Digital Tutor schützt die Privatsphäre von Lehrkräften und Schülern. Hier erfahren Sie, welche Daten verarbeitet werden.",
      sections: [
        {
          heading: "1. Verarbeitete Daten",
          body: [
            "Kontodaten: E-Mail-Adresse, Profil-ID, Name, Fach, Stadt, Telefonnummer sowie Einstellungen (Sprache, Design, Währung).",
            "Arbeitsbereichsdaten: Schülerkarten, Stundenpläne, Hausaufgaben, Kalendernotizen und Zahlungseinträge, strikt pro Konto getrennt.",
            "Hochgeladene Lernmaterialien werden lokal auf Ihrem Gerät (IndexedDB) gespeichert.",
          ],
        },
        {
          heading: "2. Zweck der Verarbeitung",
          body: [
            "Daten werden ausschließlich für Synchronisierung, Zeitplanung, Finanzübersicht und Erinnerungen verwendet.",
            "Wir verkaufen niemals personenbezogene Daten oder Schülerlisten an Dritte.",
          ],
        },
        {
          heading: "3. Zahlungsabwicklung",
          body: [
            "Digital Tutor speichert keine Kreditkartendaten. Zahlungen werden sicher über Paddle oder Google Play abgewickelt.",
          ],
        },
        {
          heading: "4. Kontolöschung",
          body: [
            "Sie können Ihr Konto und alle zugehörigen Daten jederzeit direkt unter Einstellungen → Konto löschen dauerhaft entfernen.",
            "Nach der Bestätigung werden Authentifizierung, Profil, Cloud-Daten und lokaler Browser-Cache unwiderruflich gelöscht.",
          ],
        },
      ],
    },
    refund: {
      id: "refund",
      title: "Rückerstattungs- & Kündigungsrichtlinie — Digital Tutor",
      description: "Bedingungen für Abo-Kündigung und 14-tägige Rückerstattung bei Digital Tutor.",
      updated: "Aktualisiert: 2. Dezember 2026",
      intro:
        "Digital Tutor bietet klare und faire Regelungen zur Kündigung und Rückerstattung für alle kostenpflichtigen Tarife.",
      sections: [
        {
          heading: "1. Kündigung",
          body: [
            "Sie können die automatische Verlängerung jederzeit vor dem nächsten Abrechnungsdatum auf der Premium-Seite, über Ihren Paddle-Beleg oder bei Google Play kündigen.",
            "Der Zugang bleibt bis zum Ende des bereits bezahlten Zeitraums bestehen.",
          ],
        },
        {
          heading: "2. 14-Tage-Rückerstattung",
          body: [
            "Bei versehentlicher Buchung, ungewollter Verlängerung oder technischen Problemen können Sie innerhalb von 14 Kalendertagen nach Zahlung eine vollständige Rückerstattung beantragen.",
            "Paddle-Zahlungen werden gemäß den Paddle-Käuferbedingungen innerhalb von 3–10 Werktagen auf das ursprüngliche Zahlungsmittel erstattet.",
          ],
        },
        {
          heading: "3. Antragstellung",
          body: [
            "Wenden Sie sich mit Ihrer Konto-E-Mail, Profil-ID oder Transaktionsnummer an den Support.",
          ],
        },
      ],
    },
  },
};

export function legalNavCopy(lang: Language): LegalNavCopy {
  return NAV_COPY[lang] ?? NAV_COPY.en;
}

export function legalDocument(id: LegalDocId, lang: Language): LegalDocument {
  const dict = DOCS[lang] ?? DOCS.en;
  return dict[id];
}
