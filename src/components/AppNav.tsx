import { Link, useRouterState } from "@tanstack/react-router";
import {
  CalendarDays,
  CalendarRange,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  WalletCards,
  X,
} from "lucide-react";
import { useState } from "react";

import { useAccount } from "@/lib/account";
import { useSettings } from "@/lib/app-settings";
import { partitionMobileNavItems } from "@/lib/nav-layout";
import { Clock } from "@/components/Clock";
import { NotificationCenter } from "@/components/NotificationCenter";
import { Button } from "@/components/ui/button";

function useNavItems() {
  const { t } = useSettings();
  const { account } = useAccount();
  const base = [
    { to: "/dashboard", label: t("nav_dashboard"), icon: LayoutDashboard },
    { to: "/students", label: t("nav_students"), icon: GraduationCap },
    { to: "/schedule", label: t("nav_schedule"), icon: CalendarRange },
    { to: "/finances", label: t("nav_finances"), icon: WalletCards },
    { to: "/calendar", label: t("nav_calendar"), icon: CalendarDays },
    { to: "/premium", label: t("nav_premium"), icon: Sparkles },
    { to: "/settings", label: t("nav_settings"), icon: Settings },
  ] as const;

  if (account?.isAdmin) {
    return [...base, { to: "/admin", label: t("nav_admin"), icon: ShieldCheck }] as const;
  }

  return base;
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
    <Link
      to="/"
      className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
    >
      Digital Tutor
    </Link>
  );
}

function PanelMenu({ side, onClose }: { side: "left" | "right"; onClose: () => void }) {
  const { t } = useSettings();
  const items = useNavItems();
  return (
    <div className="fixed inset-0 z-50">
      <button
        aria-label={t("mob_close")}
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
            aria-label={t("mob_close")}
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

function MobileOverflowSheet({
  items,
  onClose,
}: {
  items: ReturnType<typeof useNavItems>[number][];
  onClose: () => void;
}) {
  const { t } = useSettings();
  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <button
        type="button"
        aria-label={t("mob_close")}
        onClick={onClose}
        className="absolute inset-0 bg-background/70 backdrop-blur-sm"
      />
      <div className="absolute inset-x-0 bottom-0 rounded-t-3xl border-t border-border bg-surface px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
        <div className="mb-3 flex items-center justify-between px-1">
          <span className="font-display text-sm font-bold">{t("mob_more")}</span>
          <button
            type="button"
            aria-label={t("mob_close")}
            onClick={onClose}
            className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        <nav className="grid grid-cols-2 gap-2">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              preload="render"
              onClick={onClose}
              activeProps={{ className: "border-accent bg-accent text-accent-foreground" }}
              inactiveProps={{
                className:
                  "border-border/70 bg-background/50 text-foreground hover:border-accent/50",
              }}
              className="flex min-h-[48px] items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-sm font-semibold transition-colors"
            >
              <item.icon className="size-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

export function AppNav() {
  const { settings, t } = useSettings();
  const items = useNavItems();
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const pathname = useRouterState({
    select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname,
  });
  const style = settings.navStyle;

  if (style === "sidebar") {
    return (
      <>
        <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:h-16 sm:px-6">
            <button
              onClick={() => setOpen(true)}
              aria-label={t("nav_menu_aria")}
              className="rounded-lg border border-border/70 p-2 text-muted-foreground hover:text-foreground"
            >
              <Menu className="size-4" />
            </button>
            <Brand />
            <div className="ml-auto">
              <div className="flex items-center gap-2">
                <Clock />
                <NotificationCenter />
                <ProfileButton />
              </div>
            </div>
          </div>
        </header>
        {open ? <PanelMenu side="left" onClose={() => setOpen(false)} /> : null}
      </>
    );
  }

  const pill = (
    <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-border/70 bg-surface/90 p-1.5 shadow-lg backdrop-blur-xl">
      {items.map((item) => (
        <Link
          key={item.to}
          to={item.to}
          preload="render"
          activeProps={{ className: "bg-accent text-accent-foreground" }}
          inactiveProps={{
            className: "text-muted-foreground hover:bg-accent/10 hover:text-foreground",
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors sm:px-3.5 sm:text-sm"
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
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <Brand />
          <div className="flex items-center gap-2 md:order-3">
            <Clock />
            <NotificationCenter />
            <ProfileButton />
          </div>
          <div className="w-full overflow-x-auto md:order-2 md:w-auto">{pill}</div>
        </div>
      </header>
    );
  }

  const { primary, overflow } = partitionMobileNavItems(items);
  const overflowActive = overflow.some((item) => item.to === pathname);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:h-16 sm:px-6">
          <Brand />
          <div className="ml-auto flex items-center gap-2">
            <Clock />
            <NotificationCenter />
            <ProfileButton />
          </div>
        </div>
      </header>

      {/* Tablet & desktop floating pill (preserved verbatim) */}
      <nav className="fixed inset-x-0 bottom-0 z-50 hidden justify-center px-2 pb-[max(1rem,env(safe-area-inset-bottom))] md:flex">
        {pill}
      </nav>

      {/* Mobile docked bottom tab bar */}
      <nav
        aria-label={t("mob_nav_aria")}
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border/70 bg-surface/95 px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,0.2)] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {primary.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              preload="render"
              activeProps={{ className: "bg-accent/15 text-accent" }}
              inactiveProps={{
                className: "text-muted-foreground hover:text-foreground",
              }}
              className="flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition-colors"
            >
              <item.icon className="size-4 shrink-0" />
              <span className="max-w-full truncate leading-tight">{item.label}</span>
            </Link>
          ))}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={`flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition-colors ${
              overflowActive || moreOpen
                ? "bg-accent/15 text-accent"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <MoreHorizontal className="size-4 shrink-0" />
            <span className="max-w-full truncate leading-tight">{t("mob_more")}</span>
          </button>
        </div>
      </nav>

      {moreOpen ? (
        <MobileOverflowSheet items={overflow} onClose={() => setMoreOpen(false)} />
      ) : null}
    </>
  );
}
