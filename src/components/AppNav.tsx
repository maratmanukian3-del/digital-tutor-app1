import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  CalendarRange,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Sparkles,
} from "lucide-react";

import { useSettings } from "@/lib/app-settings";

export function AppNav() {
  const { t } = useSettings();

  const items = [
    { to: "/dashboard", label: t("nav_dashboard"), icon: LayoutDashboard },
    { to: "/students", label: t("nav_students"), icon: GraduationCap },
    { to: "/schedule", label: t("nav_schedule"), icon: CalendarRange },
    { to: "/calendar", label: t("nav_calendar"), icon: CalendarDays },
    { to: "/premium", label: t("nav_premium"), icon: Sparkles },
    { to: "/settings", label: t("nav_settings"), icon: Settings },
  ] as const;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Link to="/" className="font-display text-lg font-bold tracking-tight">
            TutorFlow
          </Link>
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-1 rounded-full border border-border/70 bg-surface/90 p-1.5 shadow-lg backdrop-blur-xl">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeProps={{ className: "bg-accent text-accent-foreground" }}
              inactiveProps={{
                className: "text-muted-foreground hover:bg-accent/10 hover:text-foreground",
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-sm"
            >
              <item.icon className="size-4" />
              <span className="hidden sm:inline">{item.label}</span>
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
