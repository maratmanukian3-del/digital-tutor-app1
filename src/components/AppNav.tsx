import { Link } from "@tanstack/react-router";
import { GraduationCap, LayoutDashboard, Settings, Sparkles } from "lucide-react";

import { useSettings } from "@/lib/app-settings";

export function AppNav() {
  const { t } = useSettings();

  const items = [
    { to: "/dashboard", label: t("nav_dashboard"), icon: LayoutDashboard },
    { to: "/students", label: t("nav_students"), icon: GraduationCap },
    { to: "/premium", label: t("nav_premium"), icon: Sparkles },
    { to: "/settings", label: t("nav_settings"), icon: Settings },
  ] as const;

  return (
    <header className="sticky top-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="font-display text-lg font-bold tracking-tight">
          TutorFlow
        </Link>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeProps={{ className: "bg-accent/15 text-accent" }}
              inactiveProps={{ className: "text-muted-foreground hover:text-foreground" }}
              className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors sm:text-sm"
            >
              <item.icon className="size-4" />
              <span className="hidden sm:inline">{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
