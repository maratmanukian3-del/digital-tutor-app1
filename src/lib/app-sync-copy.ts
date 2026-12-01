import type { Language } from "./app-settings";

export type AppSyncCopy = {
  sectionTitle: string;
  sectionHint: string;
  installBtn: string;
  downloadApkBtn: string;
  installedBadge: string;
  guideTitle: string;
  guideAndroid: string;
  guideIos: string;
  guideDesktop: string;
  guideClose: string;
  syncTitle: string;
  syncCloudHint: string;
  syncLocalHint: string;
  syncNowBtn: string;
  syncDoneToast: string;
  migrateTitle: string;
  migrateHint: string;
  migrateBtn: string;
  migrateDoneToast: string;
  fileMissingToast: string;
};

const COPY: Record<Language, AppSyncCopy> = {
  ru: {
    sectionTitle: "Приложение и синхронизация",
    sectionHint:
      "Установите приложение на устройство — все ученики, уроки и оплаты автоматически синхронизируются по вашему аккаунту.",
    installBtn: "Установить приложение",
    downloadApkBtn: "Скачать APK для Android",
    installedBadge: "Установлено как приложение",
    guideTitle: "Установка на устройство",
    guideAndroid:
      "В Chrome на Android откройте меню (⋮) в правом верхнем углу и нажмите «Установить приложение» (или «Добавить на гл. экран»).",
    guideIos:
      "В Safari на iPhone / iPad нажмите «Поделиться» внизу экрана, затем выберите «На экран „Домой“».",
    guideDesktop:
      "В Chrome или Edge нажмите значок установки в правой части адресной строки браузера.",
    guideClose: "Понятно",
    syncTitle: "Облачная синхронизация аккаунта",
    syncCloudHint: "Данные привязаны к облаку и переносятся при входе в приложении и в браузере.",
    syncLocalHint:
      "Облачная база не подключена на этом сервере — данные сохраняются только в этом браузере.",
    syncNowBtn: "Синхронизировать",
    syncDoneToast: "Данные синхронизированы с облаком",
    migrateTitle: "Найдены локальные данные в этом браузере",
    migrateHint: "Перенесите записи из браузера в ваш облачный аккаунт ({count} уч.).",
    migrateBtn: "Перенести в аккаунт",
    migrateDoneToast: "Локальные данные перенесены в аккаунт",
    fileMissingToast: "Файл не найден на этом устройстве",
  },
  uk: {
    sectionTitle: "Застосунок і синхронізація",
    sectionHint:
      "Встановіть застосунок на пристрій — усі учні, уроки та оплати автоматично синхронізуються через ваш акаунт.",
    installBtn: "Встановити застосунок",
    downloadApkBtn: "Завантажити APK для Android",
    installedBadge: "Встановлено як застосунок",
    guideTitle: "Встановлення на пристрій",
    guideAndroid:
      "У Chrome на Android відкрийте меню (⋮) угорі праворуч і натисніть «Встановити застосунок».",
    guideIos: "У Safari на iPhone / iPad натисніть «Поділитися», а потім «На екран „Домой“».",
    guideDesktop: "У Chrome або Edge натисніть значок встановлення в адресному рядку браузера.",
    guideClose: "Зрозуміло",
    syncTitle: "Хмарна синхронізація акаунта",
    syncCloudHint: "Дані збережено у хмарі й переносяться під час входу в застосунку та браузері.",
    syncLocalHint: "Хмарну базу не підключено на цьому сервері — дані зберігаються лише локально.",
    syncNowBtn: "Синхронізувати",
    syncDoneToast: "Дані синхронізовано з хмарою",
    migrateTitle: "Знайдено локальні дані в цьому браузері",
    migrateHint: "Перенесіть записи з браузера до вашого хмарного акаунта ({count} учн.).",
    migrateBtn: "Перенести в акаунт",
    migrateDoneToast: "Локальні дані перенесено в акаунт",
    fileMissingToast: "Файл не знайдено на цьому пристрої",
  },
  en: {
    sectionTitle: "App & Cloud Sync",
    sectionHint:
      "Install the app on your device — students, lessons, and payments sync automatically across browser and app when you sign in.",
    installBtn: "Install app",
    downloadApkBtn: "Download Android APK",
    installedBadge: "Installed as standalone app",
    guideTitle: "Install on your device",
    guideAndroid: "In Chrome on Android, open the menu (⋮) in the top right and tap “Install app”.",
    guideIos: "In Safari on iPhone / iPad, tap Share and choose “Add to Home Screen”.",
    guideDesktop: "In Chrome or Edge, click the install icon on the right side of the address bar.",
    guideClose: "Got it",
    syncTitle: "Account cloud sync",
    syncCloudHint: "Your data is stored in the cloud and transfers automatically when you sign in.",
    syncLocalHint: "Cloud database is not configured on this host — data stays in this browser.",
    syncNowBtn: "Sync now",
    syncDoneToast: "Data synced with cloud",
    migrateTitle: "Unsynced browser data found",
    migrateHint: "Move local records from this browser into your cloud account ({count} students).",
    migrateBtn: "Import to account",
    migrateDoneToast: "Browser data transferred to your account",
    fileMissingToast: "File not found on this device",
  },
  zh: {
    sectionTitle: "应用安装与云同步",
    sectionHint:
      "将应用安装到设备后，登录同一账号即可在浏览器与应用间自动同步学生、课程和收款数据。",
    installBtn: "安装应用",
    downloadApkBtn: "下载 Android APK",
    installedBadge: "已作为独立应用安装",
    guideTitle: "安装到设备",
    guideAndroid: "在 Android Chrome 右上角打开菜单 (⋮)，点击“安装应用”。",
    guideIos: "在 iPhone / iPad 的 Safari 中点击“共享”，然后选择“添加到主屏幕”。",
    guideDesktop: "在 Chrome 或 Edge 地址栏右侧点击安装图标。",
    guideClose: "知道了",
    syncTitle: "账号云同步",
    syncCloudHint: "数据已保存在云端，登录应用或浏览器时会自动迁移。",
    syncLocalHint: "当前服务器未配置云数据库，数据仅保存在本地浏览器。",
    syncNowBtn: "立即同步",
    syncDoneToast: "数据已与云端同步",
    migrateTitle: "发现此浏览器中的本地数据",
    migrateHint: "将浏览器中的本地记录迁移到您的云账号（{count} 位学生）。",
    migrateBtn: "迁移到账号",
    migrateDoneToast: "本地数据已迁移到账号",
    fileMissingToast: "此设备上未找到该文件",
  },
  fr: {
    sectionTitle: "Application et synchronisation",
    sectionHint:
      "Installez l'application : vos élèves, cours et paiements se synchronisent automatiquement via votre compte.",
    installBtn: "Installer l'application",
    downloadApkBtn: "Télécharger l'APK Android",
    installedBadge: "Installée en application",
    guideTitle: "Installer sur votre appareil",
    guideAndroid:
      "Dans Chrome sur Android, ouvrez le menu (⋮) en haut à droite et appuyez sur « Installer l'application ».",
    guideIos:
      "Dans Safari sur iPhone / iPad, appuyez sur Partager puis sur « Sur l'écran d'accueil ».",
    guideDesktop:
      "Dans Chrome ou Edge, cliquez sur l'icône d'installation dans la barre d'adresse.",
    guideClose: "Compris",
    syncTitle: "Synchronisation cloud du compte",
    syncCloudHint:
      "Vos données sont enregistrées dans le cloud et transférées lors de la connexion.",
    syncLocalHint:
      "Base cloud non configurée sur cet hôte — données conservées dans ce navigateur.",
    syncNowBtn: "Synchroniser",
    syncDoneToast: "Données synchronisées avec le cloud",
    migrateTitle: "Données locales détectées dans ce navigateur",
    migrateHint: "Transférez les données locales vers votre compte cloud ({count} élèves).",
    migrateBtn: "Transférer vers le compte",
    migrateDoneToast: "Données transférées vers votre compte",
    fileMissingToast: "Fichier introuvable sur cet appareil",
  },
  es: {
    sectionTitle: "Aplicación y sincronización",
    sectionHint:
      "Instala la app en tu dispositivo: tus alumnos, clases y pagos se sincronizan automáticamente con tu cuenta.",
    installBtn: "Instalar aplicación",
    downloadApkBtn: "Descargar APK para Android",
    installedBadge: "Instalada como aplicación",
    guideTitle: "Instalar en tu dispositivo",
    guideAndroid:
      "En Chrome para Android, abre el menú (⋮) arriba a la derecha y toca «Instalar aplicación».",
    guideIos: "En Safari para iPhone / iPad, toca Compartir y luego «Añadir a pantalla de inicio».",
    guideDesktop:
      "En Chrome o Edge, haz clic en el icono de instalación en la barra de direcciones.",
    guideClose: "Entendido",
    syncTitle: "Sincronización en la nube",
    syncCloudHint: "Tus datos se guardan en la nube y se transfieren al iniciar sesión.",
    syncLocalHint:
      "La base en la nube no está configurada aquí; los datos quedan en este navegador.",
    syncNowBtn: "Sincronizar ahora",
    syncDoneToast: "Datos sincronizados con la nube",
    migrateTitle: "Se encontraron datos locales en este navegador",
    migrateHint: "Transfiere los registros locales a tu cuenta en la nube ({count} alumnos).",
    migrateBtn: "Transferir a la cuenta",
    migrateDoneToast: "Datos transferidos a tu cuenta",
    fileMissingToast: "Archivo no encontrado en este dispositivo",
  },
  de: {
    sectionTitle: "App & Cloud-Synchronisierung",
    sectionHint:
      "Installiere die App auf deinem Gerät – Schüler, Stunden und Zahlungen synchronisieren sich automatisch über dein Konto.",
    installBtn: "App installieren",
    downloadApkBtn: "Android-APK herunterladen",
    installedBadge: "Als App installiert",
    guideTitle: "Auf Gerät installieren",
    guideAndroid:
      "Öffne in Chrome auf Android das Menü (⋮) oben rechts und tippe auf „App installieren“.",
    guideIos: "Tippe in Safari auf iPhone / iPad auf Teilen und „Zum Home-Bildschirm“.",
    guideDesktop: "Klicke in Chrome oder Edge auf das Installationssymbol in der Adressleiste.",
    guideClose: "Verstanden",
    syncTitle: "Cloud-Synchronisierung",
    syncCloudHint: "Deine Daten liegen in der Cloud und werden bei der Anmeldung übertragen.",
    syncLocalHint: "Cloud-Datenbank ist hier nicht konfiguriert – Daten bleiben nur lokal.",
    syncNowBtn: "Jetzt synchronisieren",
    syncDoneToast: "Daten mit der Cloud synchronisiert",
    migrateTitle: "Lokale Browserdaten gefunden",
    migrateHint:
      "Übertrage lokale Einträge aus diesem Browser in dein Cloud-Konto ({count} Schüler).",
    migrateBtn: "In Konto übertragen",
    migrateDoneToast: "Daten in dein Konto übertragen",
    fileMissingToast: "Datei auf diesem Gerät nicht gefunden",
  },
};

export function appSyncCopy(language: Language): AppSyncCopy {
  return COPY[language] ?? COPY.en;
}
