"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Edit2, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import type { UserRole } from "@/features/auth/types";
import { SITE } from "@/config/site";
import { menuItems, roleLabels, type MenuItem } from "@/components/layout/internal-nav";
import { ROUTES, getRoleHomePath } from "@/config/routes";
import { fetchManagerKpiOverview, MANAGER_COUNTS_CHANGED_EVENT } from "@/lib/api/dashboard";
import { WARRANTY_CHANGED_EVENT } from "@/lib/api/warranty";

const COLLAPSE_KEY = "internal_rail_collapsed";
const AVATAR_CLASS =
  "flex h-10 w-10 shrink-0 items-center justify-center border-2 border-black bg-primary text-sm font-black text-black shadow-[2px_2px_0_0_#000]";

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
  const hasBadge = badgeCount != null && badgeCount > 0;
  const formattedBadge = hasBadge ? (badgeCount > 99 ? "99+" : String(badgeCount)) : null;

  return (
    <Link
      href={item.href}
      aria-label={
        collapsed
          ? formattedBadge
            ? `${item.label} (${formattedBadge})`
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
          {formattedBadge && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center border border-black bg-[#fef08a] px-1 text-[9px] font-black leading-none text-black tabular-nums"
            >
              {formattedBadge}
            </span>
          )}
          <span
            role="tooltip"
            className="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap border-2 border-black bg-white px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-black opacity-0 shadow-[2px_2px_0_0_#000] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          >
            {formattedBadge ? `${item.label} (${formattedBadge})` : item.label}
          </span>
        </>
      ) : (
        <>
          <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
          {formattedBadge && (
            <span
              aria-label={`${badgeCount} mục cần xử lý`}
              className={`ml-auto shrink-0 min-w-[22px] border border-black px-1.5 py-0.5 text-center text-[10px] font-black leading-none text-black tabular-nums shadow-[1px_1px_0_0_#000] ${
                active ? "bg-white" : "bg-[#fef08a]"
              }`}
            >
              {formattedBadge}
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
  const [collapsed, setCollapsed] = useState(false);
  const [managerBadges, setManagerBadges] = useState<Record<string, number>>({});
  const { main, account } = buildNav(role);
  const active = findActive(pathname, [...main, ...account]);
  const isStudio = pathname.startsWith(ROUTES.designer.studio);
  const initial = user?.fullName?.trim().charAt(0)?.toUpperCase() || "L";

  const loadManagerBadges = useCallback(async () => {
    if (role !== "MANAGER") return;
    try {
      const overview = await fetchManagerKpiOverview({ refresh: true });
      const kpi = overview?.kpiSummary;
      if (!kpi) return;
      setManagerBadges({
        [ROUTES.manager.inventory]: kpi.lowStockModelsCount ?? 0,
        [ROUTES.manager.store]: kpi.pendingCharactersCount ?? 0,
        [ROUTES.manager.warranty]: kpi.pendingWarrantyClaimsCount ?? 0,
        [ROUTES.manager.commissions]: kpi.pendingCommissionsCount ?? 0,
      });
    } catch {
      // Silently ignore badge fetch errors so the sidebar remains stable
    }
  }, [role]);

  useEffect(() => {
    if (role !== "MANAGER") {
      setManagerBadges({});
      return;
    }
    let activeEffect = true;
    const sync = () => {
      if (!activeEffect) return;
      void loadManagerBadges();
    };

    sync();
    window.addEventListener(WARRANTY_CHANGED_EVENT, sync);
    window.addEventListener(MANAGER_COUNTS_CHANGED_EVENT, sync);
    window.addEventListener("focus", sync);

    return () => {
      activeEffect = false;
      window.removeEventListener(WARRANTY_CHANGED_EVENT, sync);
      window.removeEventListener(MANAGER_COUNTS_CHANGED_EVENT, sync);
      window.removeEventListener("focus", sync);
    };
  }, [role, pathname, loadManagerBadges]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("ps-theme");
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      // storage unavailable
    }
    return () => root.classList.remove("ps-theme");
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((current) => {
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
              collapsed ? "justify-center" : "gap-2.5"
            }`}
          >
            {collapsed && role === "STAFF" ? (
              <Link href={ROUTES.staff.profile} aria-label="Hồ sơ của tôi" title="Hồ sơ của tôi" className={AVATAR_CLASS}>
                {initial}
              </Link>
            ) : (
              <div className={AVATAR_CLASS}>{initial}</div>
            )}
            {!collapsed && (
              <div className="min-w-0">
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
                badgeCount={role === "MANAGER" ? managerBadges[item.href] : undefined}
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
