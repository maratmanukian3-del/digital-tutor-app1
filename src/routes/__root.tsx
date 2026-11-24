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
import { reportLovableError } from "../lib/lovable-error-reporting";
import { AuthProvider } from "../lib/auth";
import { SettingsProvider, useSettings } from "../lib/app-settings";
import { TutorDataProvider } from "../lib/tutor-data";
import { ProfileProvider } from "../lib/profile";
import { AccountProvider, useAccount } from "../lib/account";
import { SubscriptionProvider } from "../lib/subscription";

import { NotificationsRunner } from "../lib/notifications";
import { Toaster } from "../components/ui/sonner";
import { AppNav } from "../components/AppNav";
import { AuthDialog } from "../components/AuthDialog";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: import("@tanstack/react-router").ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Digital Tutor — учёт уроков и дохода для репетиторов" },
      {
        name: "description",
        content:
          "Уроки, ученики, домашние задания и доход в одном приложении для репетиторов любого предмета.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
  return (
    <html lang="ru" className="dark">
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

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname });
  const appRoutes = ["/dashboard", "/students", "/finances", "/schedule", "/calendar", "/profile", "/premium", "/settings"];
  const showNav = appRoutes.includes(pathname);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
      <SettingsProvider>
        <SubscriptionProvider>
        <TutorDataProvider>
          <AccountProvider>
          <ProfileProvider>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <AccessGate appRoute={showNav} />
            <OnboardingGate />
            {showNav && <AppNav />}
            <main
              key={pathname}
              className={showNav ? "animate-page-enter" : undefined}
            >
              <Outlet />
            </main>
            <NotificationsRunner />
            <Toaster />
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
  const blocked = ready && appRoute && (!account || signedOut || (settings.askPassword && !unlocked));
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
  const { account, ready } = useAccount();
  const pathname = useRouterState({ select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname });
  if (!ready || !account || account.onboarded || pathname === "/" || pathname === "/auth") {
    return null;
  }
  return <AuthDialog onClose={() => {}} />;
}
