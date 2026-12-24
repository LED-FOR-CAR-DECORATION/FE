"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Edit2, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import DeadlineAlertBell from "@/features/commission/components/DeadlineAlertBell";
import type { UserRole } from "@/features/auth/types";
import { SITE } from "@/config/site";
import { menuItems, roleLabels, type MenuItem } from "@/components/layout/internal-nav";
import { ROUTES, getRoleHomePath } from "@/config/routes";
import { fetchManagerKpiOverview, MANAGER_COUNTS_CHANGED_EVENT } from "@/lib/api/dashboard";
import { WARRANTY_CHANGED_EVENT } from "@/lib/api/warranty";
import AvatarContent from "@/features/profile/components/AvatarContent";

const COLLAPSE_KEY = "internal_rail_collapsed";
const AVATAR_CLASS =
  "flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden border-2 border-black bg-primary text-sm font-black text-black shadow-[2px_2px_0_0_#000]";

const RAIL_BUTTON_CLASS =
  "flex cursor-pointer items-center gap-2 border-2 border-black bg-white text-xs font-black uppercase tracking-wider text-black transition-all hover:bg-gray-50 hover:shadow-[2px_2px_0_0_#000] disabled:cursor-not-allowed disabled:opacity-50";

/** Paths that belong to another menu entry (e.g. publish & studio live under Store Characters). */
const PATH_ALIASES: Array<[prefix: string, owner: string]> = [
  [ROUTES.designer.publish, ROUTES.designer.characters],
  [ROUTES.designer.studio, ROUTES.designer.characters],
];

function buildNav(role: UserRole | undefined) {
  const visible = menuItems.filter((item) => role && item.roles.includes(role));
  const overview = visible.find((item) => item.label === "Tổng quan");
  const main: MenuItem[] = [
    ...(overview ? [{ ...overview, href: getRoleHomePath(role) }] : []),
    ...visible.filter((item) => item !== overview),
  ];
  // No account entries for now: there is no admin profile page yet.
  const account: MenuItem[] = [];
  return { main, account };
}

function findActive(pathname: string, items: MenuItem[]) {
  const alias = PATH_ALIASES.find(([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  const path = alias ? alias[1] : pathname;
  return [...items]
    .sort((first, second) => second.href.length - first.href.length)
    .find(({ href }) => path === href || (href !== "/" && path.startsWith(`${href}/`)));
}

function NavLink({
  item,
  active,
  collapsed,
  badgeCount,
}: {
  item: MenuItem;
  active: boolean;
  collapsed: boolean;
  badgeCount?: number;
}) {
  const Icon = item.icon;
  const hasBadge = typeof badgeCount === "number" && badgeCount > 0;
  const badgeText = hasBadge ? (badgeCount > 99 ? "99+" : String(badgeCount)) : "";

  return (
    <Link
      href={item.href}
      aria-label={
        collapsed
          ? hasBadge
            ? `${item.label} (${badgeText} việc cần xử lý)`
            : item.label
          : undefined
      }
      aria-current={active ? "page" : undefined}
      title={collapsed ? undefined : item.description}
      className={`group relative flex shrink-0 items-center gap-2.5 border-2 text-xs font-black uppercase tracking-wider transition-all ${
        collapsed ? "h-9 w-9 justify-center" : "w-full px-3 py-2"
      } ${
        active
          ? "border-black bg-primary text-black shadow-[2px_2px_0_0_#000]"
          : "border-transparent text-text-main hover:border-black hover:bg-gray-50"
      }`}
    >
      <Icon size={16} className={`shrink-0 ${active ? "text-black" : "text-primary-ink"}`} />
      {collapsed ? (
        <>
          {hasBadge && (
            <span
              aria-hidden="true"
              className="absolute -right-1.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center border border-black bg-[#fef08a] px-0.5 text-[9px] font-black leading-none text-black tabular-nums shadow-[1px_1px_0_0_#000]"
            >
              {badgeText}
            </span>
          )}
          <span
            role="tooltip"
            className="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap border-2 border-black bg-white px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-black opacity-0 shadow-[2px_2px_0_0_#000] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            {item.label}
            {hasBadge ? ` (${badgeText})` : ""}
          </span>
        </>
      ) : (
        <>
          <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
          {hasBadge && (
            <span
              aria-label={`${badgeCount} việc cần xử lý`}
              className={`ml-auto inline-flex min-w-[22px] shrink-0 items-center justify-center border border-black px-1.5 py-0.5 text-[10px] font-black leading-none tabular-nums shadow-[1px_1px_0_0_#000] ${
                active ? "bg-white text-black" : "bg-[#fef08a] text-black"
              }`}
            >
              {badgeText}
            </span>
          )}
        </>
      )}
    </Link>
  );
}

/**
 * Shared chrome for every internal role (designer, staff, manager, admin):
 * collapsible icon rail (with the account and logout), light workspace and a status bar.
 */
export default function InternalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const role = user?.role;
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [railCollapsed, setRailCollapsed] = useState(false);
  // Trình vẽ cần chỗ cho bảng vẽ nên menu luôn mở ở dạng thu gọn, không đổi lựa chọn đã lưu của các trang khác.
  const [studioCollapsed, setStudioCollapsed] = useState(true);
  const [sidebarBadges, setSidebarBadges] = useState<Record<string, number>>({});
  const { main, account } = buildNav(role);
  const active = findActive(pathname, [...main, ...account]);
  const isStudio = pathname.startsWith(ROUTES.designer.studio);
  const collapsed = isStudio ? studioCollapsed : railCollapsed;
  const initial = user?.fullName?.trim().charAt(0)?.toUpperCase() || "L";

  useEffect(() => {
    if (role !== "MANAGER") {
      setSidebarBadges({});
      return;
    }

    let cancelled = false;
    const loadBadges = (forceRefresh: boolean) => {
      fetchManagerKpiOverview({ refresh: forceRefresh })
        .then((res) => {
          if (cancelled || !res?.kpiSummary) return;
          const kpi = res.kpiSummary;
          setSidebarBadges({
            [ROUTES.manager.inventory]: kpi.lowStockModelsCount ?? 0,
            [ROUTES.manager.store]: kpi.pendingCharactersCount ?? 0,
            [ROUTES.manager.warranty]: kpi.pendingWarrantyClaimsCount ?? 0,
            [ROUTES.manager.commissions]: kpi.pendingCommissionsCount ?? 0,
          });
        })
        .catch(() => {
          // Ignore background badge refresh errors
        });
    };

    loadBadges(false);

    const handleRefreshEvent = () => loadBadges(true);
    window.addEventListener(WARRANTY_CHANGED_EVENT, handleRefreshEvent);
    window.addEventListener(MANAGER_COUNTS_CHANGED_EVENT, handleRefreshEvent);
    window.addEventListener("focus", handleRefreshEvent);
    const intervalId = window.setInterval(() => loadBadges(true), 60_000);

    return () => {
      cancelled = true;
      window.removeEventListener(WARRANTY_CHANGED_EVENT, handleRefreshEvent);
      window.removeEventListener(MANAGER_COUNTS_CHANGED_EVENT, handleRefreshEvent);
      window.removeEventListener("focus", handleRefreshEvent);
      window.clearInterval(intervalId);
    };
  }, [role, pathname]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("ps-theme");
    try {
      setRailCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      // storage unavailable
    }
    return () => root.classList.remove("ps-theme");
  }, []);

  const toggleCollapsed = () => {
    if (isStudio) return setStudioCollapsed((current) => !current);
    setRailCollapsed((current) => {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, current ? "0" : "1");
      } catch {
        // ignore
      }
      return !current;
    });
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      await logout();
      window.location.assign("/");
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : "Không thể đăng xuất. Vui lòng thử lại.");
      setLoggingOut(false);
    }
  };

  return (
    <div className="manager-shell flex h-dvh flex-col overflow-hidden text-[var(--ps-text)]">
      <div className="flex min-h-0 flex-1">
        <nav
          aria-label="Menu nội bộ"
          className={`flex shrink-0 flex-col border-r-2 border-black bg-white py-3 transition-[width] duration-200 ${
            collapsed ? "w-14 items-center px-2" : "w-60 px-3"
          }`}
        >
          {/* User / Role header matching CustomerSidebar */}
          <div
            className={`mb-3 flex shrink-0 items-center border-b-2 border-black pb-3 ${
              collapsed ? "flex-col justify-center gap-2" : "gap-2.5"
            }`}
          >
            {collapsed && role === "STAFF" ? (
              <Link href={ROUTES.staff.profile} aria-label="Hồ sơ của tôi" title="Hồ sơ của tôi" className={AVATAR_CLASS}>
                <AvatarContent src={user?.avatarUrl} initial={initial} />
              </Link>
            ) : (
              <div className={AVATAR_CLASS}>
                <AvatarContent src={user?.avatarUrl} initial={initial} />
              </div>
            )}
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-black uppercase text-black">
                  {user?.fullName ?? "Người dùng"}
                </p>
                {role === "STAFF" ? (
                  <Link
                    href={ROUTES.staff.profile}
                    className="mt-0.5 inline-flex cursor-pointer items-center gap-1 text-[11px] font-bold text-text-muted hover:text-primary-ink hover:underline"
                  >
                    <Edit2 size={11} /> Sửa hồ sơ
                  </Link>
                ) : (
                  <p className="mt-0.5 truncate text-[11px] font-bold text-text-muted">
                    {role ? roleLabels[role] : "Nội bộ"}
                  </p>
                )}
              </div>
            )}
            {user && (role === "DESIGNER" || role === "STAFF" || role === "MANAGER") && (
              <DeadlineAlertBell key={user.userId} role={role} userId={String(user.userId)} collapsed={collapsed} />
            )}
          </div>

          <div
            className={`flex flex-1 flex-col gap-1.5 ${
              collapsed ? "items-center overflow-visible" : "overflow-y-auto pr-0.5 no-scrollbar"
            }`}
          >
            {main.map((item) => (
              <NavLink
                key={item.href}
                item={item}
                active={item === active}
                collapsed={collapsed}
                badgeCount={sidebarBadges[item.href]}
              />
            ))}
            <div className="relative mt-1">
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-label={collapsed ? "Đăng xuất" : undefined}
                className={`group relative flex shrink-0 cursor-pointer items-center gap-2.5 border-2 border-red-600 bg-red-50 text-xs font-black uppercase tracking-wider text-red-700 transition-all hover:bg-red-600 hover:text-white hover:shadow-[2px_2px_0_0_#000] disabled:cursor-not-allowed disabled:opacity-60 ${
                  collapsed ? "h-9 w-9 justify-center" : "w-full px-3 py-2"
                }`}
              >
                <LogOut size={16} className="shrink-0 text-red-600 transition-colors group-hover:text-white" />
                {collapsed ? (
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap border-2 border-red-600 bg-red-600 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-white opacity-0 shadow-[2px_2px_0_0_#000] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    {loggingOut ? "Đang thoát..." : "Đăng xuất"}
                  </span>
                ) : (
                  <span className="min-w-0 leading-snug">
                    {loggingOut ? "Đang thoát..." : "Đăng xuất"}
                  </span>
                )}
              </button>
              {logoutError && (
                <p
                  role="alert"
                  className="mt-1.5 border-2 border-red-500 bg-red-50 px-3 py-2 text-xs font-bold text-red-700"
                >
                  {logoutError}
                </p>
              )}
            </div>
          </div>
          {account.length > 0 && (
            <div
              className={`mt-2 flex flex-col gap-1.5 border-t-2 border-black pt-2.5 ${
                collapsed ? "items-center" : ""
              }`}
            >
              {account.map((item) => (
                <NavLink key={item.href} item={item} active={item === active} collapsed={collapsed} />
              ))}
            </div>
          )}
          <div className={`mt-2.5 flex shrink-0 flex-col gap-1.5 border-t-2 border-black pt-2.5 ${collapsed ? "items-center" : ""}`}>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
              title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
              className={`${RAIL_BUTTON_CLASS} ${collapsed ? "h-9 w-9 justify-center" : "w-full px-3 py-2"}`}
            >
              {collapsed ? (
                <PanelLeftOpen size={16} className="text-primary-ink" />
              ) : (
                <PanelLeftClose size={16} className="text-primary-ink" />
              )}
              {!collapsed && <span>Thu gọn</span>}
            </button>
          </div>
        </nav>

        <main
          className={`manager-main min-w-0 flex-1 ${
            isStudio
              ? "flex flex-col overflow-y-auto p-0 lg:overflow-hidden"
              : "overflow-y-auto p-6"
          }`}
        >
          {children}
        </main>
      </div>

      <footer className="ps-statusbar flex h-6 shrink-0 items-center gap-4 px-3 text-[11px]">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2d6a4f]" aria-hidden="true" />
          Sẵn sàng
        </span>
        <span className="truncate">{active?.label ?? ""}</span>
        <span className="ml-auto hidden sm:inline">{SITE.name} · {role ? roleLabels[role] : "Nội bộ"}</span>
      </footer>
    </div>
  );
}
