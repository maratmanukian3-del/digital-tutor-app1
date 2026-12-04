import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useNavigate,
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { AuthProvider, useAuth } from "../lib/auth";
import { SettingsProvider, useSettings, type Language } from "../lib/app-settings";
import { TutorDataProvider } from "../lib/tutor-data";
import { ProfileProvider } from "../lib/profile";
import { AccountProvider, useAccount } from "../lib/account";
import { SubscriptionProvider } from "../lib/subscription";

import { NotificationsRunner } from "../lib/notifications";
import { StudentPortalSync } from "../components/StudentPortalSync";
import { Toaster } from "../components/ui/sonner";
import { AppNav } from "../components/AppNav";
import { AuthDialog } from "../components/AuthDialog";
import { SubscriptionGrantModal } from "../components/SubscriptionGrantModal";
import { configureSupabaseRuntime } from "../integrations/supabase/client";
import { configureApkRuntime } from "../lib/pwa-install";
import { resolvePublicSupabaseEnv } from "../lib/supabase-env";
import { buildResetNavigationOptions, parseRecoveryParams } from "../lib/auth-recovery";

const ERROR_FALLBACK_COPY: Record<
  Language,
  { title: string; sub: string; retry: string; home: string }
> = {
  ru: {
    title: "Страница не загрузилась",
    sub: "Произошла ошибка. Попробуйте обновить страницу или вернуться на главную.",
    retry: "Повторить",
    home: "На главную",
  },
  uk: {
    title: "Сторінка не завантажилась",
    sub: "Сталася помилка. Спробуйте оновити сторінку або повернутися на головну.",
    retry: "Спробувати ще раз",
    home: "На головну",
  },
  en: {
    title: "This page didn't load",
    sub: "Something went wrong on our end. You can try refreshing or head back home.",
    retry: "Try again",
    home: "Go home",
  },
  zh: {
    title: "页面加载失败",
    sub: "发生了一些问题，请尝试刷新页面或返回首页。",
    retry: "重试",
    home: "返回首页",
  },
  fr: {
    title: "La page ne s'est pas chargée",
    sub: "Un problème est survenu. Essayez d'actualiser ou de revenir à l'accueil.",
    retry: "Réessayer",
    home: "Retour à l'accueil",
  },
  es: {
    title: "Esta página no cargó",
    sub: "Algo salió mal. Puedes intentar recargar o volver al inicio.",
    retry: "Intentar de nuevo",
    home: "Ir al inicio",
  },
  de: {
    title: "Diese Seite wurde nicht geladen",
    sub: "Etwas ist schiefgelaufen. Versuchen Sie es erneut oder kehren Sie zur Startseite zurück.",
    retry: "Erneut versuchen",
    home: "Zur Startseite",
  },
};

function readFallbackLanguage(): Language {
  if (typeof document !== "undefined") {
    const attr = document.documentElement.getAttribute("lang");
    if (attr && attr in ERROR_FALLBACK_COPY) return attr as Language;
  }
  return "en";
}

function NotFoundComponent() {
  const { t } = useSettings();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t("not_found_title")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("not_found_sub")}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("not_found_home")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: import("@tanstack/react-router").ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const copy = ERROR_FALLBACK_COPY[readFallbackLanguage()];

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{copy.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{copy.sub}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {copy.retry}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {copy.home}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: () => {
    if (typeof process === "undefined") {
      return { url: "", key: "", apkUrl: "" };
    }
    const { url, key } = resolvePublicSupabaseEnv(process.env);
    return {
      url,
      key,
      apkUrl: process.env["VITE_APK_DOWNLOAD_URL"] || process.env["APK_DOWNLOAD_URL"] || "",
    };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Digital Tutor — CRM и учёт уроков для репетиторов" },
      {
        name: "description",
        content:
          "Ведите расписание уроков, карточки учеников, домашние задания, оплаты и расчёт дохода репетитора в одном приложении. До 3 учеников бесплатно.",
      },
      {
        name: "keywords",
        content:
          "учет уроков репетитора, CRM для репетиторов, расписание репетитора, учет учеников и оплат, калькулятор дохода репетитора, Digital Tutor",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Digital Tutor" },
      { property: "og:title", content: "Digital Tutor — CRM и учёт уроков для репетиторов" },
      {
        property: "og:description",
        content:
          "Расписание, ученики, домашние задания, оплаты и доход репетитора в одном приложении.",
      },
      { property: "og:image", content: "/icons/icon-512.png" },
      { property: "og:image:width", content: "512" },
      { property: "og:image:height", content: "512" },
      {
        property: "og:image:alt",
        content: "Digital Tutor — приложение учёта уроков и дохода для репетиторов",
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Digital Tutor — CRM и учёт уроков для репетиторов" },
      {
        name: "twitter:description",
        content:
          "Уроки, ученики, домашние задания, оплаты и доход в одном приложении для репетиторов любого предмета.",
      },
      { name: "twitter:image", content: "/icons/icon-512.png" },
      {
        name: "twitter:image:alt",
        content: "Digital Tutor — приложение учёта уроков и дохода для репетиторов",
      },
      { name: "theme-color", content: "#0a0a1a" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-title", content: "Digital Tutor" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600&family=Sora:wght@600;700;800&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const publicEnv = Route.useLoaderData();
  configureSupabaseRuntime(publicEnv);
  configureApkRuntime(publicEnv?.apkUrl);
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function SuspendedScreen() {
  const { account, signOut } = useAccount();
  const { t } = useSettings();
  if (!account) return null;
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md rounded-3xl bg-surface p-7 text-center ring-1 ring-destructive/40 shadow-2xl">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
          <span className="font-display text-xl font-extrabold">!</span>
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold">{t("banned_title")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("banned_sub")}</p>
        <div className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 p-3.5 text-left text-xs">
          <div className="font-semibold uppercase tracking-wide text-destructive">
            {t("banned_reason_label")}
          </div>
          <div className="mt-1 text-sm font-semibold text-foreground">
            {account.banReason || t("banned_reason_fallback")}
          </div>
        </div>
        <div className="mt-3 rounded-xl border border-border/70 bg-background/60 p-3 text-left text-xs">
          <div>
            <span className="text-muted-foreground">{t("auth_email")}: </span>
            <span className="font-semibold">{account.email}</span>
          </div>
          <div className="mt-1">
            <span className="text-muted-foreground">{t("profile_id_label")}: </span>
            <span className="font-mono font-bold">{account.profileId}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="mt-6 w-full rounded-xl bg-accent px-4 py-3 text-sm font-bold text-accent-foreground transition-opacity hover:opacity-90"
        >
          {t("settings_signout")}
        </button>
      </div>
    </div>
  );
}

function RootContent() {
  const pathname = useRouterState({
    select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname,
  });
  const navigate = useNavigate();
  const { recovery } = useAuth();
  const { account, ready, unlocked, onboardedReady } = useAccount();
  const { settings } = useSettings();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const parsed = parseRecoveryParams(window.location.search, window.location.hash, pathname);
    if ((recovery || parsed.hasRecoverySignal) && pathname !== "/reset-password") {
      void navigate(
        buildResetNavigationOptions(window.location.search, window.location.hash) as never,
      );
    }
  }, [recovery, pathname, navigate]);

  const appRoutes = [
    "/dashboard",
    "/students",
    "/finances",
    "/schedule",
    "/calendar",
    "/profile",
    "/premium",
    "/settings",
    "/admin",
  ];
  const showNav = appRoutes.includes(pathname);
  const isBanned = Boolean(ready && account?.banned && !account.isAdmin);

  if (isBanned) {
    return (
      <>
        <SuspendedScreen />
        <Toaster />
      </>
    );
  }

  return (
    <>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <AccessGate appRoute={showNav} />
      <OnboardingGate />
      {showNav && <AppNav />}
      <main key={pathname} className={showNav ? "animate-page-enter" : undefined}>
        <Outlet />
      </main>
      {ready && onboardedReady && account?.onboarded && showNav ? <SubscriptionGrantModal /> : null}
      <NotificationsRunner />
      <StudentPortalSync />
      <Toaster />
    </>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const publicEnv = Route.useLoaderData();
  configureSupabaseRuntime(publicEnv);
  configureApkRuntime(publicEnv?.apkUrl);
  const pathname = useRouterState({
    select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname,
  });

  if (pathname === "/u" || pathname === "/s") {
    return (
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SettingsProvider>
            <main key={pathname}>
              <Outlet />
            </main>
            <Toaster />
          </SettingsProvider>
        </AuthProvider>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SettingsProvider>
          <SubscriptionProvider>
            <TutorDataProvider>
              <AccountProvider>
                <ProfileProvider>
                  <RootContent />
                </ProfileProvider>
              </AccountProvider>
            </TutorDataProvider>
          </SubscriptionProvider>
        </SettingsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

/** Пускает в кабинет только вошедшего пользователя; при «Запрашивать пароль» — после ввода пароля в этой сессии. */
function AccessGate({ appRoute }: { appRoute: boolean }) {
  const { account, unlocked, ready, signedOut } = useAccount();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const blocked =
    ready && appRoute && (!account || signedOut || (settings.askPassword && !unlocked));
  useEffect(() => {
    document.documentElement.classList.toggle("compact", settings.compact);
  }, [settings.compact]);
  useEffect(() => {
    if (blocked) navigate({ to: "/", replace: true });
  }, [blocked, navigate]);
  return null;
}

/** Открывает диалог заполнения профиля, если пользователь авторизован, но ещё не заполнил данные */
function OnboardingGate() {
  const { account, ready, onboardedReady } = useAccount();
  const { recovery } = useAuth();
  const pathname = useRouterState({
    select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname,
  });
  if (
    !ready ||
    !onboardedReady ||
    !account ||
    recovery ||
    account.onboarded ||
    account.banned ||
    pathname === "/" ||
    pathname === "/auth" ||
    pathname === "/reset-password" ||
    pathname === "/terms" ||
    pathname === "/privacy" ||
    pathname === "/refund"
  ) {
    return null;
  }
  return <AuthDialog onClose={() => {}} />;
}
