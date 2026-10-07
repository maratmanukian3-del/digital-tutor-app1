import type { Language } from "@/lib/app-settings";

export type FaqItem = { q: string; a: string };
export type FaqGroup = { title: string; items: FaqItem[] };

export const FAQ: Record<Language, FaqGroup[]> = {
  "ru": [
    {
      "title": "Начало работы",
      "items": [
        {
          "q": "С чего начать?",
          "a": "Добавьте ученика на странице «Ученики»: укажите имя, предмет или уровень, цену урока, время и дни недели. Регулярные занятия появятся в кабинете и расписании."
        },
        {
          "q": "Для каких предметов подходит Digital Tutor?",
          "a": "Для любых предметов. Предмет и уровень вы указываете сами; можно выбрать несколько дней занятий в неделю."
        }
      ]
    },
    {
      "title": "Ученики и домашние задания",
      "items": [
        {
          "q": "Как редактировать ученика и найти его?",
          "a": "Кнопка «Редактировать» открывает отдельное окно посередине экрана. Поиск отбирает имена, начинающиеся с введённых букв, и действует также в блоке домашних заданий."
        },
        {
          "q": "Где хранятся материалы и домашние задания?",
          "a": "Материалы и ссылки находятся в карточке ученика. Домашние задания — в отдельном блоке на странице «Ученики», с датой и отметкой о сдаче."
        }
      ]
    },
    {
      "title": "Финансы и оплата",
      "items": [
        {
          "q": "Где отметить оплату и увидеть долг?",
          "a": "На странице «Финансы» задайте дату и сумму, затем нажмите кнопку отметки оплаты. После просрочки неоплаченная сумма становится красной. В следующем месячном цикле отметку нужно поставить заново."
        },
        {
          "q": "Что показывают суммы и автоотметка?",
          "a": "«Ожидается» — сумма платежей доступных учеников, «Оплачено» — отмеченные платежи, «Задолженность» — просроченные суммы. Расчётный доход — прогноз по расписанию текущего месяца, не полученные деньги. Автоотметка помечает просроченный платёж без подтверждения поступления денег."
        }
      ]
    },
    {
      "title": "Доход, расписание и календарь",
      "items": [
        {
          "q": "Почему доход отличается от прогноза?",
          "a": "Сегодня доход учитывает только отмеченные уроки: снятие галочки убирает сумму. За неделю и месяц добавляется расчёт по расписанию за прошедшие дни. Отдельной истории подтверждения каждого прошлого урока пока нет. Смена валюты меняет обозначение, но не пересчитывает цены по курсу."
        },
        {
          "q": "Чем расписание отличается от календаря?",
          "a": "Расписание показывает регулярные уроки по неделям и месяцам. Можно листать прошлые и будущие периоды. Календарь предназначен для заметок на конкретные даты. Аналитика Pro показывает отдельные дни; в неделе семь столбиков."
        }
      ]
    },
    {
      "title": "Профиль, язык и данные",
      "items": [
        {
          "q": "Где профиль и как изменить аватар?",
          "a": "Откройте значок человека справа сверху. Фото можно выбрать только из галереи. В профиле доступны личные данные, публичная ссылка и выбор информации, которой вы делитесь."
        },
        {
          "q": "Как работает язык и где сохраняются данные?",
          "a": "Язык выбирается на главной или в настройках и применяется к интерфейсу. Ученики, тариф и настройки сохраняются в браузере на этом устройстве; очистка его данных может их удалить. Не считайте вход гарантией резервной копии."
        }
      ]
    },
    {
      "title": "Тарифы и напоминания",
      "items": [
        {
          "q": "Чем отличаются тарифы и что будет при снижении тарифа?",
          "a": "Free: до 3 учеников. Premium: до 7 и возможности Free. Premium Pro: безлимит, подробная аналитика и напоминания. При снижении тарифа лишние карточки остаются с замками, без удаления; в домашних заданиях и финансах они скрыты. Экспорт Excel/PDF и резервные копии пока не доступны."
        },
        {
          "q": "Как подключить напоминания и оплачивается ли тариф?",
          "a": "Напоминания Pro предназначены репетитору: о занятиях за 10, 30 или 60 минут и об оплате в выбранный день месяца. Они работают при открытом приложении; для системных уведомлений нужно разрешение браузера. Сообщения ученикам не отправляются. Сейчас выбор тарифа не списывает деньги."
        }
      ]
    }
  ],
  "uk": [
    {
      "title": "Початок роботи",
      "items": [
        {
          "q": "З чого почати?",
          "a": "Додайте учня на сторінці «Учні»: ім’я, предмет або рівень, ціну уроку, час і дні тижня. Регулярні заняття з’являться в кабінеті та розкладі."
        },
        {
          "q": "Для яких предметів підходить застосунок?",
          "a": "Для будь-яких. Предмет і рівень ви вказуєте самі; можна обрати кілька днів занять на тиждень."
        }
      ]
    },
    {
      "title": "Учні та домашні завдання",
      "items": [
        {
          "q": "Як редагувати й шукати учня?",
          "a": "Кнопка редагування відкриває окреме вікно посередині екрана. Пошук відбирає імена, що починаються з введених літер, також у блоці домашніх завдань."
        },
        {
          "q": "Де матеріали та домашні завдання?",
          "a": "Матеріали й посилання зберігаються в картці. Домашні завдання — в окремому блоці сторінки «Учні», з датою та відміткою про здачу."
        }
      ]
    },
    {
      "title": "Фінанси та оплати",
      "items": [
        {
          "q": "Де відмітити оплату та побачити борг?",
          "a": "У «Фінансах» задайте дату й суму та відмітьте оплату. Прострочена неоплачена сума стає червоною. У наступному місячному циклі відмітку потрібно поставити знову."
        },
        {
          "q": "Що означають підсумки й автовідмітка?",
          "a": "Очікується — сума платежів доступних учнів; сплачено — відмічені платежі; борг — прострочені суми. Розрахунковий дохід — прогноз за розкладом поточного місяця, не отримані гроші. Автовідмітка позначає прострочений платіж без підтвердження надходження коштів."
        }
      ]
    },
    {
      "title": "Дохід, розклад і календар",
      "items": [
        {
          "q": "Чому дохід відрізняється від прогнозу?",
          "a": "Сьогодні враховуються лише відмічені уроки; зняття галочки прибирає суму. Тиждень і місяць також включають розрахунок за розкладом за минулі дні. Окремої історії підтвердження кожного минулого уроку поки немає. Зміна валюти не конвертує ціни за курсом."
        },
        {
          "q": "Чим розклад відрізняється від календаря?",
          "a": "Розклад показує регулярні уроки за тижнями та місяцями, включно з минулими й майбутніми періодами. Календар — нотатки на конкретні дати. Аналітика Pro показує окремі дні: сім стовпчиків за тиждень."
        }
      ]
    },
    {
      "title": "Профіль, мова та дані",
      "items": [
        {
          "q": "Де профіль і як змінити фото?",
          "a": "Натисніть значок людини справа вгорі. Аватар обирається лише з галереї. У профілі є особисті дані, публічне посилання й вибір інформації для поширення."
        },
        {
          "q": "Як змінити мову та де дані?",
          "a": "Мова обирається на головній або в налаштуваннях. Учні, тариф і налаштування зберігаються у браузері цього пристрою; очищення даних може їх видалити. Вхід не гарантує резервної копії."
        }
      ]
    },
    {
      "title": "Тарифи та нагадування",
      "items": [
        {
          "q": "Чим відрізняються тарифи?",
          "a": "Free — до 3 учнів; Premium — до 7 та можливості Free; Pro — безліміт, докладна аналітика й нагадування. Після зниження тарифу зайві картки заблоковано, але не видалено; у фінансах і домашніх завданнях їх приховано. Експорт Excel/PDF і резервні копії поки недоступні."
        },
        {
          "q": "Як працюють нагадування та оплата тарифу?",
          "a": "Pro нагадує репетитору про уроки за 10, 30 або 60 хвилин та про оплату в обраний день місяця, поки застосунок відкрито. Системні сповіщення потребують дозволу браузера. Учням повідомлення не надсилаються. Вибір тарифу зараз не списує гроші."
        }
      ]
    }
  ],
  "en": [
    {
      "title": "Getting started",
      "items": [
        {
          "q": "How do I start?",
          "a": "Add a student on Students: enter their name, subject or level, lesson price, time and weekdays. Recurring lessons appear in Dashboard and Schedule."
        },
        {
          "q": "Which subjects are supported?",
          "a": "Any subject. You enter the subject and level yourself and can select several lesson days per week."
        }
      ]
    },
    {
      "title": "Students and homework",
      "items": [
        {
          "q": "How do I edit and find a student?",
          "a": "Edit opens a separate window in the centre of the screen. Search selects names starting with the letters entered, including the homework list."
        },
        {
          "q": "Where are materials and homework?",
          "a": "Materials and links are in the student record. Homework has a separate section on Students, with an assigned date and submission mark."
        }
      ]
    },
    {
      "title": "Finances and payments",
      "items": [
        {
          "q": "Where do I mark a payment and see debt?",
          "a": "In Finances, enter a date and amount, then mark the payment. An overdue unpaid amount turns red. The mark must be set again for the next monthly cycle."
        },
        {
          "q": "What do the totals and auto-mark mean?",
          "a": "Expected totals payments for accessible students; Paid totals marked payments; Debt totals overdue amounts. Projected income forecasts the current month’s scheduled lessons, not money received. Auto-mark marks an overdue payment without verifying money was received."
        }
      ]
    },
    {
      "title": "Income, schedule and calendar",
      "items": [
        {
          "q": "Why does income differ from the forecast?",
          "a": "Today counts marked lessons only; unchecking removes the amount. Week and month also include scheduled lessons for past days. There is no separate confirmation history for each past lesson yet. Changing currency changes the symbol, not prices at an exchange rate."
        },
        {
          "q": "Schedule or calendar?",
          "a": "Schedule shows recurring lessons by week and month, with past and future periods. Calendar holds notes on specific dates. Pro analytics shows individual days, with seven bars per week."
        }
      ]
    },
    {
      "title": "Profile, language and data",
      "items": [
        {
          "q": "Where is my profile and avatar?",
          "a": "Open the person icon at the top right. Choose a photo from your gallery only. Profile includes personal details, a public link and controls for the information you share."
        },
        {
          "q": "How do language and data storage work?",
          "a": "Choose a language on the home page or in Settings. Students, plan and settings are saved in this device’s browser; clearing browser data may remove them. Signing in is not a guarantee of a backup."
        }
      ]
    },
    {
      "title": "Plans and reminders",
      "items": [
        {
          "q": "How do plans and downgrades work?",
          "a": "Free allows 3 students; Premium allows 7 and includes Free features; Pro adds unlimited students, detailed analytics and reminders. After a downgrade, extra records remain locked rather than deleted and are hidden from homework and Finances. Excel/PDF export and backups are not available yet."
        },
        {
          "q": "How do reminders and plan payments work?",
          "a": "Pro reminds the tutor about lessons 10, 30 or 60 minutes beforehand and payments on a chosen monthly day, while the app is open. System notifications require browser permission. No messages are sent to students. Selecting a plan currently does not charge you."
        }
      ]
    }
  ],
  "zh": [
    {
      "title": "开始使用",
      "items": [
        {
          "q": "如何开始？",
          "a": "在学生页面添加学生，填写姓名、科目或级别、课时价格、时间和每周上课日。固定课程会出现在工作台和课表中。"
        },
        {
          "q": "支持哪些科目？",
          "a": "任何科目。科目和级别由您填写，每周可选择多个上课日。"
        }
      ]
    },
    {
      "title": "学生和作业",
      "items": [
        {
          "q": "如何编辑和搜索学生？",
          "a": "编辑会打开屏幕中央的独立窗口。搜索筛选以输入文字开头的姓名，同样适用于作业列表。"
        },
        {
          "q": "教材和作业在哪里？",
          "a": "教材和链接在学生档案中。作业位于学生页面的独立区域，包含布置日期和提交标记。"
        }
      ]
    },
    {
      "title": "财务和付款",
      "items": [
        {
          "q": "在哪里标记付款和查看欠款？",
          "a": "在财务页面输入日期和金额并标记付款。逾期未付金额显示为红色。下一个月度周期需要重新标记。"
        },
        {
          "q": "汇总和自动标记是什么意思？",
          "a": "预期为可访问学生的付款总额，已付为已标记付款，欠款为逾期金额。预计收入是本月课表预测，不是实际收款。自动标记会将逾期款项标记为已付，不会核实到账。"
        }
      ]
    },
    {
      "title": "收入、课表和日历",
      "items": [
        {
          "q": "收入为什么不同于预测？",
          "a": "今日仅统计已标记的课程，取消标记会移除金额。周和月还包括过去日期的课表计算。目前没有每节历史课程的独立确认记录。切换货币仅改变符号，不按汇率转换价格。"
        },
        {
          "q": "课表与日历有什么区别？",
          "a": "课表按周和月显示固定课程，可查看过去和未来。日历用于具体日期的笔记。Pro分析按天显示，一周七个柱状条。"
        }
      ]
    },
    {
      "title": "个人资料、语言和数据",
      "items": [
        {
          "q": "个人资料和头像在哪里？",
          "a": "点击右上角人物图标。头像只能从相册选择。资料包含个人信息、公开链接和分享内容选项。"
        },
        {
          "q": "如何设置语言和保存数据？",
          "a": "在首页或设置中选择语言。学生、套餐和设置保存在此设备浏览器中，清除浏览器数据可能删除它们。登录不保证备份。"
        }
      ]
    },
    {
      "title": "套餐和提醒",
      "items": [
        {
          "q": "套餐和降级如何工作？",
          "a": "Free最多3名学生，Premium最多7名且包含Free功能，Pro支持无限学生、详细分析和提醒。降级后多余档案保留但锁定，在作业和财务中隐藏。暂不支持Excel/PDF导出和备份。"
        },
        {
          "q": "提醒和套餐付款如何工作？",
          "a": "Pro在应用打开时提前10、30或60分钟提醒教师课程，并在指定月度日期提醒付款。系统通知需浏览器许可，不向学生发送消息。目前选择套餐不会扣费。"
        }
      ]
    }
  ],
  "fr": [
    {
      "title": "Premiers pas",
      "items": [
        {
          "q": "Comment commencer ?",
          "a": "Ajoutez un élève dans Élèves : nom, matière ou niveau, tarif, heure et jours de cours. Les cours réguliers apparaissent dans le tableau de bord et le planning."
        },
        {
          "q": "Quelles matières sont acceptées ?",
          "a": "Toutes. Vous renseignez la matière et le niveau et pouvez choisir plusieurs jours de cours par semaine."
        }
      ]
    },
    {
      "title": "Élèves et devoirs",
      "items": [
        {
          "q": "Comment modifier et rechercher un élève ?",
          "a": "Modifier ouvre une fenêtre au centre de l’écran. La recherche sélectionne les noms commençant par les lettres saisies, y compris dans les devoirs."
        },
        {
          "q": "Où sont les supports et devoirs ?",
          "a": "Les supports et liens sont dans la fiche élève. Les devoirs ont une section séparée dans Élèves, avec date et indication de remise."
        }
      ]
    },
    {
      "title": "Finances et paiements",
      "items": [
        {
          "q": "Où noter un paiement et une dette ?",
          "a": "Dans Finances, indiquez la date et le montant, puis marquez le paiement. Un montant impayé en retard devient rouge. Il faut renouveler la marque au prochain cycle mensuel."
        },
        {
          "q": "Que signifient les totaux et la marque automatique ?",
          "a": "Attendu totalise les paiements des élèves accessibles ; Payé, les paiements marqués ; Dette, les montants en retard. Le revenu prévisionnel suit le planning du mois, pas les encaissements. La marque automatique valide un paiement en retard sans vérifier sa réception."
        }
      ]
    },
    {
      "title": "Revenus, planning et calendrier",
      "items": [
        {
          "q": "Pourquoi le revenu diffère-t-il de la prévision ?",
          "a": "Aujourd’hui ne compte que les cours marqués ; décocher retire le montant. Semaine et mois incluent aussi les cours planifiés des jours passés. Il n’y a pas encore d’historique de confirmation pour chaque ancien cours. La devise change le symbole sans conversion au taux de change."
        },
        {
          "q": "Planning ou calendrier ?",
          "a": "Le planning montre les cours réguliers par semaine et mois, passés ou futurs. Le calendrier contient des notes datées. L’analyse Pro affiche un jour par barre, soit sept barres par semaine."
        }
      ]
    },
    {
      "title": "Profil, langue et données",
      "items": [
        {
          "q": "Où sont le profil et l’avatar ?",
          "a": "Ouvrez l’icône de personne en haut à droite. Seules les photos de votre galerie sont proposées. Le profil contient vos coordonnées, un lien public et le choix des informations partagées."
        },
        {
          "q": "Comment fonctionnent langue et sauvegarde ?",
          "a": "Choisissez la langue sur l’accueil ou dans les paramètres. Élèves, forfait et paramètres sont conservés dans le navigateur de cet appareil ; les effacer peut supprimer les données. La connexion ne garantit pas une sauvegarde."
        }
      ]
    },
    {
      "title": "Forfaits et rappels",
      "items": [
        {
          "q": "Quels forfaits et que se passe-t-il après une réduction ?",
          "a": "Free : 3 élèves ; Premium : 7 avec les fonctions Free ; Pro : élèves illimités, analyses détaillées et rappels. Les fiches excédentaires restent verrouillées, non supprimées, et masquées dans les devoirs et Finances. Export Excel/PDF et sauvegardes ne sont pas encore disponibles."
        },
        {
          "q": "Comment fonctionnent rappels et paiement du forfait ?",
          "a": "Pro rappelle au professeur les cours 10, 30 ou 60 minutes avant, et les paiements un jour mensuel choisi, lorsque l’application est ouverte. Les notifications système nécessitent une autorisation. Aucun message n’est envoyé aux élèves. Choisir un forfait ne débite actuellement rien."
        }
      ]
    }
  ],
  "es": [
    {
      "title": "Primeros pasos",
      "items": [
        {
          "q": "¿Cómo empezar?",
          "a": "Añade un alumno en Alumnos: nombre, materia o nivel, precio, hora y días de clase. Las clases regulares aparecen en el panel y el horario."
        },
        {
          "q": "¿Qué materias se admiten?",
          "a": "Cualquiera. Introduces la materia y el nivel y puedes elegir varios días de clase por semana."
        }
      ]
    },
    {
      "title": "Alumnos y tareas",
      "items": [
        {
          "q": "¿Cómo editar y buscar un alumno?",
          "a": "Editar abre una ventana en el centro de la pantalla. La búsqueda selecciona nombres que comienzan con las letras introducidas, también en las tareas."
        },
        {
          "q": "¿Dónde están materiales y tareas?",
          "a": "Los materiales y enlaces están en la ficha. Las tareas tienen una sección separada en Alumnos, con fecha y marca de entrega."
        }
      ]
    },
    {
      "title": "Finanzas y pagos",
      "items": [
        {
          "q": "¿Dónde marcar un pago y ver deudas?",
          "a": "En Finanzas, indica fecha e importe y marca el pago. Un importe vencido sin pagar se muestra en rojo. La marca debe renovarse en el siguiente ciclo mensual."
        },
        {
          "q": "¿Qué significan los totales y la marca automática?",
          "a": "Esperado suma pagos de alumnos accesibles; Pagado, pagos marcados; Deuda, importes vencidos. El ingreso previsto calcula el horario del mes, no dinero recibido. La marca automática marca un pago vencido sin verificar que se haya recibido."
        }
      ]
    },
    {
      "title": "Ingresos, horario y calendario",
      "items": [
        {
          "q": "¿Por qué difieren ingresos y previsión?",
          "a": "Hoy solo cuenta clases marcadas; desmarcar quita el importe. Semana y mes incluyen también clases programadas de días pasados. Todavía no hay un historial de confirmación de cada clase anterior. Cambiar moneda cambia el símbolo, sin conversión por tipo de cambio."
        },
        {
          "q": "¿Horario o calendario?",
          "a": "El horario muestra clases regulares por semanas y meses pasados o futuros. El calendario guarda notas por fecha. El análisis Pro muestra un día por barra: siete por semana."
        }
      ]
    },
    {
      "title": "Perfil, idioma y datos",
      "items": [
        {
          "q": "¿Dónde están perfil y avatar?",
          "a": "Abre el icono de persona arriba a la derecha. Solo se pueden elegir fotos de la galería. El perfil incluye datos personales, enlace público y opciones sobre qué compartir."
        },
        {
          "q": "¿Cómo funcionan idioma y almacenamiento?",
          "a": "Elige idioma en la página principal o en Ajustes. Alumnos, plan y ajustes se guardan en el navegador de este dispositivo; borrarlo puede eliminar los datos. Iniciar sesión no garantiza una copia de seguridad."
        }
      ]
    },
    {
      "title": "Planes y recordatorios",
      "items": [
        {
          "q": "¿Qué planes hay y qué ocurre al bajar de plan?",
          "a": "Free permite 3 alumnos; Premium, 7 y funciones Free; Pro añade alumnos ilimitados, análisis detallado y recordatorios. Las fichas extra quedan bloqueadas, no borradas, y ocultas en tareas y Finanzas. La exportación Excel/PDF y las copias de seguridad aún no están disponibles."
        },
        {
          "q": "¿Cómo funcionan recordatorios y pagos del plan?",
          "a": "Pro recuerda al tutor clases con 10, 30 o 60 minutos de antelación y pagos en un día mensual elegido, mientras la aplicación está abierta. Las notificaciones del sistema requieren permiso. No se envían mensajes a alumnos. Elegir plan actualmente no cobra dinero."
        }
      ]
    }
  ],
  "de": [
    {
      "title": "Erste Schritte",
      "items": [
        {
          "q": "Wie beginne ich?",
          "a": "Fügen Sie unter Schüler einen Schüler hinzu: Name, Fach oder Niveau, Preis, Uhrzeit und Wochentage. Regelmäßige Stunden erscheinen im Dashboard und Stundenplan."
        },
        {
          "q": "Welche Fächer werden unterstützt?",
          "a": "Alle. Fach und Niveau tragen Sie selbst ein; mehrere Unterrichtstage pro Woche sind möglich."
        }
      ]
    },
    {
      "title": "Schüler und Hausaufgaben",
      "items": [
        {
          "q": "Wie bearbeite und suche ich Schüler?",
          "a": "Bearbeiten öffnet ein separates Fenster in der Bildschirmmitte. Die Suche wählt Namen, die mit den eingegebenen Buchstaben beginnen, auch bei Hausaufgaben."
        },
        {
          "q": "Wo sind Materialien und Hausaufgaben?",
          "a": "Materialien und Links stehen in der Schülerakte. Hausaufgaben haben einen eigenen Bereich unter Schüler, mit Datum und Abgabemarkierung."
        }
      ]
    },
    {
      "title": "Finanzen und Zahlungen",
      "items": [
        {
          "q": "Wo markiere ich Zahlungen und sehe Schulden?",
          "a": "Tragen Sie unter Finanzen Datum und Betrag ein und markieren Sie die Zahlung. Ein überfälliger unbezahlter Betrag wird rot. Im nächsten Monatszyklus muss erneut markiert werden."
        },
        {
          "q": "Was bedeuten Summen und automatische Markierung?",
          "a": "Erwartet summiert Zahlungen zugänglicher Schüler, Bezahlt markierte Zahlungen, Schulden überfällige Beträge. Erwarteter Unterrichtsertrag ist eine Monatsprognose, kein Geldeingang. Automatische Markierung markiert überfällige Zahlungen ohne den Eingang zu prüfen."
        }
      ]
    },
    {
      "title": "Einkommen, Stundenplan und Kalender",
      "items": [
        {
          "q": "Warum unterscheidet sich Einkommen von der Prognose?",
          "a": "Heute zählt nur markierte Stunden; das Entfernen der Markierung entfernt den Betrag. Woche und Monat berücksichtigen auch geplante Stunden vergangener Tage. Eine Bestätigungshistorie jeder vergangenen Stunde fehlt noch. Ein Währungswechsel ändert das Symbol ohne Wechselkursumrechnung."
        },
        {
          "q": "Stundenplan oder Kalender?",
          "a": "Der Stundenplan zeigt regelmäßige Stunden nach Woche und Monat, auch vergangene und zukünftige Zeiträume. Der Kalender enthält datierte Notizen. Pro-Analysen zeigen einzelne Tage: sieben Balken pro Woche."
        }
      ]
    },
    {
      "title": "Profil, Sprache und Daten",
      "items": [
        {
          "q": "Wo sind Profil und Avatar?",
          "a": "Öffnen Sie das Personensymbol oben rechts. Fotos können nur aus der Galerie gewählt werden. Das Profil enthält persönliche Angaben, einen öffentlichen Link und Freigabeeinstellungen."
        },
        {
          "q": "Wie funktionieren Sprache und Datenspeicherung?",
          "a": "Wählen Sie die Sprache auf der Startseite oder in Einstellungen. Schüler, Tarif und Einstellungen bleiben im Browser dieses Geräts; das Löschen seiner Daten kann sie entfernen. Eine Anmeldung garantiert keine Sicherung."
        }
      ]
    },
    {
      "title": "Tarife und Erinnerungen",
      "items": [
        {
          "q": "Welche Tarife gibt es und was passiert bei Herabstufung?",
          "a": "Free: 3 Schüler; Premium: 7 und Free-Funktionen; Pro: unbegrenzte Schüler, Detailanalysen und Erinnerungen. Zusätzliche Akten bleiben gesperrt statt gelöscht und sind bei Hausaufgaben und Finanzen verborgen. Excel/PDF-Export und Sicherungen sind noch nicht verfügbar."
        },
        {
          "q": "Wie funktionieren Erinnerungen und Tarifzahlungen?",
          "a": "Pro erinnert Lehrkräfte 10, 30 oder 60 Minuten vor Stunden und an einem gewählten Monatstag an Zahlungen, bei geöffneter App. Systemmeldungen benötigen Browsererlaubnis. Schüler erhalten keine Nachrichten. Die Tarifwahl löst derzeit keine Abbuchung aus."
        }
      ]
    }
  ]
};
