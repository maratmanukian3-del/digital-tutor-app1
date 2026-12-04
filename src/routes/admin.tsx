import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  History,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { downloadCsvFile } from "@/lib/csv-export";

import { SEO } from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/lib/account";
import {
  formatAdminAuditDetail,
  matchesUserQuery,
  type AdminAuditEntry,
  type DirectoryUser,
  type PlanId,
} from "@/lib/admin-logic";
import { LOCALES, useSettings } from "@/lib/app-settings";
import { ROUTE_SEO } from "@/lib/seo";
import {
  adminDeleteUser,
  adminGrantUserPlan,
  adminToggleUserBan,
  fetchAdminDirectory,
} from "@/lib/directory-client";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Админ-панель — Digital Tutor" },
      {
        name: "description",
        content: "Управление пользователями, выдача подписок и блокировка по ID профиля.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const DURATION_PRESETS: { id: string; labelKey: string; days: number | null }[] = [
  { id: "7d", labelKey: "adm_preset_7d", days: 7 },
  { id: "14d", labelKey: "adm_preset_14d", days: 14 },
  { id: "30d", labelKey: "adm_preset_30d", days: 30 },
  { id: "90d", labelKey: "adm_preset_90d", days: 90 },
  { id: "180d", labelKey: "adm_preset_180d", days: 180 },
  { id: "365d", labelKey: "adm_preset_365d", days: 365 },
  { id: "lifetime", labelKey: "sub_modal_forever_cap", days: null },
];

const BAN_REASON_PRESET_KEYS = [
  "adm_ban_preset_1",
  "adm_ban_preset_2",
  "adm_ban_preset_3",
  "adm_ban_preset_4",
  "adm_ban_preset_5",
] as const;

const inputClass =
  "w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm outline-none focus:border-accent";

function planTitle(plan: PlanId) {
  if (plan === "pro") return "Premium Pro";
  if (plan === "premium") return "Premium";
  return "Free";
}

function AdminPage() {
  const { account } = useAccount();
  const { settings, t } = useSettings();
  const locale = LOCALES[settings.language];

  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [audit, setAudit] = useState<AdminAuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "paid" | "free" | "banned">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetail, setMobileDetail] = useState(false);

  const [targetPlan, setTargetPlan] = useState<PlanId>("premium");
  const [durationKey, setDurationKey] = useState<string>("30d");
  const [customDays, setCustomDays] = useState<string>("");
  const [banReason, setBanReason] = useState<string>("");
  const [banError, setBanError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const loadDirectory = useCallback(async () => {
    if (!account?.isAdmin || !account.email) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await fetchAdminDirectory(account.email);
      setUsers(data.users);
      setAudit(data.audit);
      setSelectedId((prev) => {
        if (prev && data.users.some((u) => u.userId === prev)) return prev;
        return data.users[0]?.userId ?? null;
      });
    } finally {
      setLoading(false);
    }
  }, [account?.isAdmin, account?.email]);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (!matchesUserQuery(u, query)) return false;
      if (filter === "paid") return u.subscription.plan !== "free";
      if (filter === "free") return u.subscription.plan === "free";
      if (filter === "banned") return u.banned;
      return true;
    });
  }, [users, query, filter]);

  const selectedUser = useMemo(() => {
    if (!filteredUsers.length) {
      return users.find((u) => u.userId === selectedId) ?? null;
    }
    return filteredUsers.find((u) => u.userId === selectedId) ?? filteredUsers[0] ?? null;
  }, [filteredUsers, users, selectedId]);

  const selectedUserId = selectedUser?.userId;
  const selectedUserPlan = selectedUser?.subscription.plan;
  const selectedUserBanReason = selectedUser?.banReason;
  useEffect(() => {
    if (!selectedUserId) return;
    setTargetPlan(selectedUserPlan === "free" ? "premium" : (selectedUserPlan ?? "premium"));
    setBanReason(selectedUserBanReason || "");
    setBanError(null);
    setDeleteConfirmId(null);
  }, [selectedUserId, selectedUserPlan, selectedUserBanReason]);

  const stats = useMemo(() => {
    const total = users.length;
    const paid = users.filter((u) => u.subscription.plan !== "free").length;
    const banned = users.filter((u) => u.banned).length;
    return { total, paid, banned };
  }, [users]);

  if (!account?.isAdmin) {
    return (
      <div className="min-h-screen bg-background px-4 py-16 text-foreground">
        <SEO
          title={ROUTE_SEO.admin[settings.language].title}
          description={ROUTE_SEO.admin[settings.language].description}
          path="/admin"
          noIndex
        />
        <div className="mx-auto max-w-md rounded-3xl bg-surface p-8 text-center ring-1 ring-border">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <ShieldAlert className="size-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold">{t("adm_denied_title")}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t("adm_denied_sub")}</p>
          <Button asChild className="mt-6 rounded-full bg-accent px-6 text-accent-foreground">
            <Link to="/dashboard">{t("adm_back_dash")}</Link>
          </Button>
        </div>
      </div>
    );
  }

  const resolveDurationDays = (): number | null => {
    if (customDays.trim()) {
      const parsed = Number(customDays.trim());
      if (Number.isFinite(parsed) && parsed > 0) return Math.round(parsed);
    }
    const preset = DURATION_PRESETS.find((p) => p.id === durationKey);
    return preset ? preset.days : 30;
  };

  const handleGrantPlan = async (planOverride?: PlanId) => {
    if (!selectedUser || !account.email) return;
    const plan = planOverride ?? targetPlan;
    const durationDays = plan === "free" ? null : resolveDurationDays();

    if (
      plan !== "free" &&
      customDays.trim() &&
      (!Number.isFinite(Number(customDays.trim())) || Number(customDays.trim()) <= 0)
    ) {
      toast.error(t("adm_err_days"));
      return;
    }

    setBusy(true);
    try {
      const res = await adminGrantUserPlan({
        actorEmail: account.email,
        targetIdentifier: selectedUser.profileId,
        plan,
        durationDays,
      });
      setUsers((prev) => prev.map((u) => (u.userId === res.user.userId ? res.user : u)));
      setAudit((prev) => [res.audit, ...prev]);
      toast.success(`${res.user.profileId}: ${res.audit.detail}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("adm_err_plan"));
    } finally {
      setBusy(false);
    }
  };

  const handleToggleBan = async (banned: boolean) => {
    if (!selectedUser || !account.email) return;
    const trimmedReason = banReason.trim();
    if (banned && !trimmedReason) {
      const msg = t("adm_err_ban_reason");
      setBanError(msg);
      toast.error(msg);
      return;
    }
    setBanError(null);
    setBusy(true);
    try {
      const res = await adminToggleUserBan({
        actorEmail: account.email,
        targetIdentifier: selectedUser.profileId,
        banned,
        reason: banned ? trimmedReason : "",
      });
      setUsers((prev) => prev.map((u) => (u.userId === res.user.userId ? res.user : u)));
      setAudit((prev) => [res.audit, ...prev]);
      toast.success(`${res.user.profileId}: ${res.audit.detail}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("adm_err_ban"));
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!selectedUser || !account.email || selectedUser.isAdmin) return;
    if (deleteConfirmId !== selectedUser.userId) {
      setDeleteConfirmId(selectedUser.userId);
      return;
    }
    setBusy(true);
    try {
      await adminDeleteUser({
        actorEmail: account.email,
        userId: selectedUser.userId,
        email: selectedUser.email,
      });
      setUsers((prev) => prev.filter((u) => u.userId !== selectedUser.userId));
      setAudit((prev) =>
        prev.filter((a) => a.targetEmail.toLowerCase() !== selectedUser.email.toLowerCase()),
      );
      setDeleteConfirmId(null);
      setSelectedId(null);
      setMobileDetail(false);
      toast.success(t("adm_delete_done"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t("adm_err_ban"));
    } finally {
      setBusy(false);
    }
  };

  const formatExpiry = (u: DirectoryUser) => {
    if (u.subscription.plan === "free") return "—";
    if (u.subscription.lifetime || !u.subscription.expiresAt) return t("sub_modal_forever_cap");
    const dt = new Date(u.subscription.expiresAt);
    return Number.isNaN(dt.getTime())
      ? "—"
      : `${t("adm_until_prefix")} ${dt.toLocaleDateString(locale)}`;
  };

  return (
    <div className="min-h-screen bg-background pb-32 text-foreground">
      <SEO
        title={ROUTE_SEO.admin[settings.language].title}
        description={ROUTE_SEO.admin[settings.language].description}
        path="/admin"
        noIndex
      />
      <main className="mx-auto max-w-6xl px-3.5 py-6 sm:px-6 sm:py-12">
        <div className="animate-rise flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
              <ShieldCheck className="size-3.5" />
              {t("adm_badge")}
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight sm:text-4xl">
              {t("adm_title")}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{t("adm_sub")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => {
                const headers = [
                  t("adm_csv_col_id"),
                  t("adm_csv_col_name"),
                  "Email",
                  t("adm_csv_col_subject"),
                  t("adm_csv_col_city"),
                  t("adm_csv_col_role"),
                  t("adm_csv_col_status"),
                  t("adm_csv_col_ban_reason"),
                  t("adm_csv_col_plan"),
                  t("adm_csv_col_expiry"),
                  t("adm_csv_col_by_admin"),
                  t("adm_csv_col_updated"),
                ];
                const rows = filteredUsers.map((u) => [
                  u.profileId,
                  u.fullName || "—",
                  u.email,
                  u.subject || "—",
                  u.city || "—",
                  u.isAdmin ? t("adm_role_admin") : t("adm_role_user"),
                  u.banned ? t("adm_status_banned") : t("adm_status_active"),
                  u.banReason || "",
                  planTitle(u.subscription.plan),
                  formatExpiry(u),
                  u.subscription.grantedByAdmin ? t("adm_yes") : t("adm_no"),
                  new Date(u.updatedAt).toLocaleString(locale),
                ]);
                const dateStamp = new Date().toISOString().slice(0, 10);
                downloadCsvFile(`digital-tutor-users-${dateStamp}.csv`, headers, rows);
                toast.success(t("adm_exported_count").replace("{n}", String(filteredUsers.length)));
              }}
              disabled={loading || filteredUsers.length === 0}
              className="rounded-full"
            >
              <Download className="mr-2 size-3.5" />
              {t("export_csv")}
            </Button>
            <Button
              variant="outline"
              onClick={() => void loadDirectory()}
              disabled={loading}
              className="rounded-full"
            >
              <RefreshCw className={`mr-2 size-3.5 ${loading ? "animate-spin" : ""}`} />
              {t("adm_refresh")}
            </Button>
          </div>
        </div>

        <section className="animate-rise mt-6 grid grid-cols-3 gap-2 sm:mt-7 sm:gap-4">
          <div className="min-w-0 rounded-2xl bg-surface p-3 ring-1 ring-border sm:p-5">
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground sm:gap-2 sm:text-xs">
              <Users className="size-3.5 shrink-0 text-accent sm:size-4" />
              <span className="truncate">{t("adm_stat_total")}</span>
            </div>
            <div className="mt-1.5 font-display text-xl font-extrabold tabular-nums sm:mt-2 sm:text-3xl">
              {stats.total}
            </div>
          </div>
          <div className="min-w-0 rounded-2xl bg-surface p-3 ring-1 ring-border sm:p-5">
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground sm:gap-2 sm:text-xs">
              <Crown className="size-3.5 shrink-0 text-accent sm:size-4" />
              <span className="truncate">{t("adm_stat_paid")}</span>
            </div>
            <div className="mt-1.5 font-display text-xl font-extrabold tabular-nums sm:mt-2 sm:text-3xl">
              {stats.paid}
            </div>
          </div>
          <div className="min-w-0 rounded-2xl bg-surface p-3 ring-1 ring-border sm:p-5">
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground sm:gap-2 sm:text-xs">
              <Ban className="size-3.5 shrink-0 text-destructive sm:size-4" />
              <span className="truncate">{t("adm_stat_banned")}</span>
            </div>
            <div className="mt-1.5 font-display text-xl font-extrabold tabular-nums sm:mt-2 sm:text-3xl">
              {stats.banned}
            </div>
          </div>
        </section>

        <section className="animate-rise mt-6 rounded-2xl bg-surface p-4 ring-1 ring-border sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-0 w-full sm:min-w-[240px] sm:flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                aria-label={t("adm_search_aria")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("adm_search_ph")}
                className={`${inputClass} pl-10`}
              />
            </div>
            <div className="flex flex-wrap rounded-xl border border-border bg-background/50 p-1">
              {(
                [
                  { id: "all", label: t("adm_filter_all") },
                  { id: "paid", label: "Premium / Pro" },
                  { id: "free", label: "Free" },
                  { id: "banned", label: t("adm_filter_banned") },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filter === item.id
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <div className="mt-5 grid gap-6 sm:mt-6 lg:grid-cols-[1.1fr_1fr]">
          <section
            className={`${mobileDetail ? "hidden md:block" : "block"} min-w-0 rounded-2xl bg-surface p-4 ring-1 ring-border sm:p-6`}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">
                {t("adm_users_title").replace("{n}", String(filteredUsers.length))}
              </h2>
            </div>

            {loading ? (
              <p className="py-8 text-center text-sm text-muted-foreground">{t("adm_loading")}</p>
            ) : filteredUsers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center">
                <p className="text-sm font-semibold">{t("adm_empty_title")}</p>
                <p className="mt-1 text-xs text-muted-foreground">{t("adm_empty_sub")}</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredUsers.map((u) => {
                  const selected = selectedUser?.userId === u.userId;
                  return (
                    <button
                      key={u.userId}
                      type="button"
                      onClick={() => {
                        setSelectedId(u.userId);
                        setMobileDetail(true);
                      }}
                      className={`w-full rounded-xl border p-3.5 text-left transition-all sm:p-4 ${
                        selected
                          ? "border-accent bg-accent/10"
                          : "border-border/70 bg-background/40 hover:border-accent/50"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-sm">{u.fullName || u.email}</span>
                            {u.isAdmin ? (
                              <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase text-accent">
                                {t("adm_role_short")}
                              </span>
                            ) : null}
                            {u.banned ? (
                              <span className="rounded-full bg-destructive/20 px-2 py-0.5 text-[10px] font-bold uppercase text-destructive">
                                {t("adm_status_banned")}
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-muted-foreground">
                            {u.email}
                            {u.subject ? ` · ${u.subject}` : ""}
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="rounded-md border border-border bg-background/80 px-2 py-0.5 font-mono text-xs font-bold tracking-wider">
                            {u.profileId}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              u.subscription.plan === "free"
                                ? "text-muted-foreground"
                                : "text-accent"
                            }`}
                          >
                            {planTitle(u.subscription.plan)}
                            {u.subscription.plan !== "free" ? ` (${formatExpiry(u)})` : ""}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section
            className={`${mobileDetail ? "block" : "hidden md:block"} min-w-0 rounded-2xl bg-surface p-4 ring-1 ring-border sm:p-6`}
          >
            <button
              type="button"
              onClick={() => setMobileDetail(false)}
              className="mb-4 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-background/50 px-3.5 py-1.5 text-xs font-semibold text-foreground md:hidden"
            >
              <ArrowLeft className="size-3.5" />
              {t("mob_back_list")}
            </button>
            {!selectedUser ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                {t("adm_select_hint")}
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 pb-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-lg font-extrabold tracking-wider text-accent">
                        {selectedUser.profileId}
                      </span>
                      <button
                        type="button"
                        aria-label={`${t("profile_id_copy")} ${selectedUser.profileId}`}
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(selectedUser.profileId);
                          } catch {
                            /* ignore */
                          }
                          setCopiedId(selectedUser.profileId);
                          toast.success(`${t("profile_id_copied")}: ${selectedUser.profileId}`);
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="rounded-md border border-border p-1 text-muted-foreground hover:text-foreground"
                      >
                        {copiedId === selectedUser.profileId ? (
                          <Check className="size-3.5 text-accent" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                      </button>
                    </div>
                    <h2 className="mt-1 font-display text-xl font-bold">
                      {selectedUser.fullName || t("adm_no_name")}
                    </h2>
                    <p className="text-xs text-muted-foreground">{selectedUser.email}</p>
                    {selectedUser.subject || selectedUser.city ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[selectedUser.subject, selectedUser.city].filter(Boolean).join(" · ")}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        selectedUser.banned
                          ? "bg-destructive/15 text-destructive"
                          : "bg-accent/15 text-accent"
                      }`}
                    >
                      {selectedUser.banned ? (
                        <>
                          <Ban className="size-3.5" />
                          {t("adm_status_banned")}
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="size-3.5" />
                          {t("adm_status_active")}
                        </>
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t("adm_current_plan")}{" "}
                      <strong className="text-foreground">
                        {planTitle(selectedUser.subscription.plan)}
                      </strong>{" "}
                      {selectedUser.subscription.plan !== "free"
                        ? `(${formatExpiry(selectedUser)})`
                        : ""}
                    </span>
                  </div>
                </div>

                <div className="mt-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold">
                    <Sparkles className="size-4 text-accent" />
                    {t("adm_grant_title")}
                  </h3>

                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {(["free", "premium", "pro"] as const).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setTargetPlan(p)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors ${
                          targetPlan === p
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border bg-background/50 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {planTitle(p)}
                      </button>
                    ))}
                  </div>

                  {targetPlan !== "free" ? (
                    <div className="mt-4">
                      <span className="mb-2 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("adm_duration_label")}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {DURATION_PRESETS.map((preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setDurationKey(preset.id);
                              setCustomDays("");
                            }}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                              !customDays && durationKey === preset.id
                                ? "border-accent bg-accent/15 text-accent"
                                : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            {t(preset.labelKey)}
                          </button>
                        ))}
                      </div>
                      <label className="mt-3 block">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {t("adm_custom_days_label")}
                        </span>
                        <input
                          type="number"
                          min={1}
                          placeholder={t("adm_custom_days_ph")}
                          value={customDays}
                          onChange={(e) => setCustomDays(e.target.value)}
                          className={inputClass}
                        />
                      </label>
                    </div>
                  ) : null}

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleGrantPlan()}
                      className="flex-1 rounded-xl bg-accent font-bold text-accent-foreground hover:bg-accent/90"
                    >
                      {targetPlan === "free"
                        ? t("adm_reset_free")
                        : t("adm_grant_btn").replace("{plan}", planTitle(targetPlan))}
                    </Button>
                    {selectedUser.subscription.plan !== "free" && targetPlan !== "free" ? (
                      <Button
                        type="button"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void handleGrantPlan("free")}
                        className="rounded-xl"
                      >
                        {t("adm_revoke_btn")}
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-6 border-t border-border/60 pt-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold">
                    <Ban className="size-4 text-destructive" />
                    {t("adm_ban_title")}
                  </h3>

                  {selectedUser.isAdmin ? (
                    <p className="mt-2 text-xs text-muted-foreground">{t("adm_ban_protected")}</p>
                  ) : selectedUser.banned ? (
                    <>
                      <div className="mt-3 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs">
                        <div className="font-semibold uppercase tracking-wide text-destructive">
                          {t("adm_ban_current_reason")}
                        </div>
                        <div className="mt-1 font-medium text-foreground">
                          {selectedUser.banReason || t("banned_reason_fallback")}
                        </div>
                      </div>
                      <div className="mt-3">
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggleBan(false)}
                          className="w-full rounded-xl bg-accent font-bold text-accent-foreground hover:bg-accent/90"
                        >
                          {t("adm_unban_btn")}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mt-3">
                        <span className="mb-2 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {t("adm_ban_presets_label")}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {BAN_REASON_PRESET_KEYS.map((key) => {
                            const label = t(key);
                            const active = banReason.trim() === label;
                            return (
                              <button
                                key={key}
                                type="button"
                                onClick={() => {
                                  setBanReason(label);
                                  setBanError(null);
                                }}
                                className={`rounded-lg border px-2.5 py-1.5 text-left text-xs font-semibold transition-colors ${
                                  active
                                    ? "border-destructive bg-destructive/15 text-destructive"
                                    : "border-border bg-background/40 text-muted-foreground hover:border-destructive/40 hover:text-foreground"
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <label className="mt-3 block">
                        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          {t("adm_ban_reason_label")} <span className="text-destructive">*</span>
                        </span>
                        <input
                          required
                          aria-invalid={Boolean(banError)}
                          value={banReason}
                          onChange={(e) => {
                            setBanReason(e.target.value);
                            if (banError) setBanError(null);
                          }}
                          placeholder={t("adm_ban_reason_ph")}
                          className={`${inputClass} ${banError ? "border-destructive focus:border-destructive" : ""}`}
                        />
                      </label>
                      {banError ? (
                        <div className="mt-2 flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          <AlertCircle className="size-3.5 shrink-0" />
                          <span>{banError}</span>
                        </div>
                      ) : null}
                      <div className="mt-3">
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={busy}
                          onClick={() => void handleToggleBan(true)}
                          className="w-full rounded-xl font-bold"
                        >
                          {t("adm_ban_btn").replace("{id}", selectedUser.profileId)}
                        </Button>
                      </div>
                    </>
                  )}

                  {!selectedUser.isAdmin ? (
                    <div className="mt-4 border-t border-border/50 pt-4">
                      {deleteConfirmId === selectedUser.userId ? (
                        <div className="space-y-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3">
                          <p className="text-xs font-semibold text-destructive">
                            {t("adm_delete_confirm").replace("{email}", selectedUser.email)}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              disabled={busy}
                              data-testid="adm-delete-confirm"
                              onClick={() => void handleDeleteUser()}
                              className="flex-1 rounded-lg font-bold"
                            >
                              <Trash2 className="mr-1.5 size-3.5" />
                              {t("adm_delete_btn")}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={busy}
                              onClick={() => setDeleteConfirmId(null)}
                              className="rounded-lg"
                            >
                              {t("cancel")}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={busy}
                          data-testid="adm-delete-btn"
                          onClick={() => setDeleteConfirmId(selectedUser.userId)}
                          className="w-full rounded-xl border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="mr-2 size-4" />
                          {t("adm_delete_btn")}
                        </Button>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            )}
          </section>
        </div>

        <section className="mt-6 rounded-2xl bg-surface p-5 ring-1 ring-border sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <History className="size-4 text-accent" />
            {t("adm_audit_title")}
          </h2>
          {audit.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">{t("adm_audit_empty")}</p>
          ) : (
            <div className="mt-3 divide-y divide-border/60">
              {audit.slice(0, 12).map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border border-border bg-background/70 px-2 py-0.5 font-mono font-bold">
                      {entry.targetProfileId}
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatAdminAuditDetail(entry, t)}
                    </span>
                    <span className="text-muted-foreground">({entry.targetEmail})</span>
                  </div>
                  <span className="text-muted-foreground">
                    {new Date(entry.at).toLocaleString(locale)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
