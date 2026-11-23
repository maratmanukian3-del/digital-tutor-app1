import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  CalendarRange,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Settings,
  Sparkles,
  User,
  WalletCards,
  X,
} from "lucide-react";
import { useState } from "react";

import { useSettings } from "@/lib/app-settings";
import { Clock } from "@/components/Clock";
import { Button } from "@/components/ui/button";

function useNavItems() {
  const { t } = useSettings();
  return [
    { to: "/dashboard", label: t("nav_dashboard"), icon: LayoutDashboard },
    { to: "/students", label: t("nav_students"), icon: GraduationCap },
    { to: "/finances", label: t("nav_finances"), icon: WalletCards },
    { to: "/report", label: t("feat_report_nav"), icon: FileText },
    { to: "/schedule", label: t("nav_schedule"), icon: CalendarRange },
    { to: "/calendar", label: t("nav_calendar"), icon: CalendarDays },
    { to: "/premium", label: t("nav_premium"), icon: Sparkles },
    { to: "/settings", label: t("nav_settings"), icon: Settings },
  ] as const;
}

function ProfileButton() {
  const { t } = useSettings();
  return (
    <Button
      asChild
      size="icon"
      variant="outline"
      className="shrink-0 rounded-full"
      title={t("nav_profile")}
    >
      <Link to="/profile" aria-label={t("nav_profile")} preload="render">
        <User />
      </Link>
    </Button>
  );
}

function Brand() {
  return (
    <Link to="/" className="font-display text-lg font-bold tracking-tight">
      Digital Tutor
    </Link>
  );
}

function PanelMenu({ side, onClose }: { side: "left" | "right"; onClose: () => void }) {
  const items = useNavItems();
  return (
    <div className="fixed inset-0 z-50">
      <button
        aria-label="close menu"
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
      />
      <div
        className={`absolute top-0 h-full w-64 max-w-[80vw] border-border bg-surface p-4 shadow-2xl ${
          side === "left" ? "left-0 border-r" : "right-0 border-l"
        }`}
      >
        <div className="mb-4 flex items-center justify-between">
          <Brand />
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        <nav className="flex flex-col gap-1">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              preload="render"
              onClick={onClose}
              activeProps={{ className: "bg-accent text-accent-foreground" }}
              inactiveProps={{
                className: "text-muted-foreground hover:bg-accent/10 hover:text-foreground",
              }}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors"
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function AppNav() {
  const { settings } = useSettings();
  const items = useNavItems();
  const [open, setOpen] = useState(false);
  const style = settings.navStyle;

  if (style === "sidebar") {
    return (
      <>
        <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
            <button
              onClick={() => setOpen(true)}
              aria-label="menu"
              className="rounded-lg border border-border/70 p-2 text-muted-foreground hover:text-foreground"
            >
              <Menu className="size-4" />
            </button>
            <Brand />
            <div className="ml-auto">
              <div className="flex items-center gap-2">
                <Clock />
                <ProfileButton />
              </div>
            </div>
          </div>
        </header>
        {open ? <PanelMenu side="left" onClose={() => setOpen(false)} /> : null}
      </>
    );
  }

  const pill = (wrap = false) => (
    <div
      className={`flex max-w-full items-center gap-1 rounded-full border border-border/70 bg-surface/90 p-1.5 shadow-lg backdrop-blur-xl ${
        wrap ? "flex-wrap" : "overflow-x-auto"
      }`}
    >
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          preload="render"
          activeProps={{ className: "bg-accent text-accent-foreground" }}
          inactiveProps={{
            className: "text-muted-foreground hover:bg-accent/10 hover:text-foreground",
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-full px-2 py-2 text-xs font-semibold transition-colors sm:text-sm"
        >
          <item.icon className="size-4" />
          <span className="hidden md:inline">{item.label}</span>
        </Link>
      ))}
    </div>
  );

  if (style === "top") {
    return (
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 pt-2 sm:px-6">
          <Brand />
          <div className="ml-auto flex items-center gap-2">
            <Clock />
            <ProfileButton />
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl px-4 py-2 sm:px-6">{pill()}</div>
      </header>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Brand />
          <div className="ml-auto flex items-center gap-2">
            <Clock />
            <ProfileButton />
          </div>
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-50 flex justify-center px-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        {pill()}
      </nav>
    </>
  );
}
