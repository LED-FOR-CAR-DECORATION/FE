"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Edit2, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import type { UserRole } from "@/features/auth/types";
import { SITE } from "@/config/site";
import { menuItems, roleLabels, type MenuItem } from "@/components/layout/internal-nav";
import { ROUTES, getRoleHomePath } from "@/config/routes";

const COLLAPSE_KEY = "internal_rail_collapsed";

/** Paths that belong to another menu entry (e.g. the studio lives under "Danh sách nhân vật"). */
const PATH_ALIASES: Array<[prefix: string, owner: string]> = [[ROUTES.designer.studio, ROUTES.designer.characters]];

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

function NavLink({ item, active, collapsed }: { item: MenuItem; active: boolean; collapsed: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-label={collapsed ? item.label : undefined}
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
        <span
          role="tooltip"
          className="pointer-events-none absolute left-full z-50 ml-2.5 whitespace-nowrap border-2 border-black bg-white px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-black opacity-0 shadow-[2px_2px_0_0_#000] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {item.label}
        </span>
      ) : (
        <span className="min-w-0 leading-snug">{item.label}</span>
      )}
    </Link>
  );
}

function ProfileBadge({ name }: { name?: string }) {
  return (
    <>
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2d6a4f] text-[10px] font-black text-white">
        {name?.charAt(0)?.toUpperCase() ?? "M"}
      </span>
      <span className="hidden max-w-44 truncate text-[12px] font-medium sm:inline">{name ?? "Người dùng"}</span>
    </>
  );
}

/**
 * Shared chrome for every internal role (designer, staff, manager, admin):
 * thin menu bar, collapsible icon rail, light workspace and a status bar.
 */
export default function InternalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const role = user?.role;
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const { main, account } = buildNav(role);
  const active = findActive(pathname, [...main, ...account]);
  const isStudio = pathname.startsWith(ROUTES.designer.studio);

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
      <header className="ps-menubar relative flex h-10 shrink-0 items-center gap-2 px-2 text-[12px]">
        <Link
          href={getRoleHomePath(role)}
          aria-label={`${SITE.name} — trang chủ nội bộ`}
          className="flex items-center gap-2 rounded-[4px] px-1 py-0.5"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-[4px] bg-[#2d6a4f] text-[11px] font-black text-white">{SITE.name[0]}</span>
          <span className="hidden text-[13px] font-black tracking-tight sm:inline">{SITE.name}</span>
        </Link>
        <span className="rounded-[3px] bg-[var(--ps-active)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#2d6a4f]">
          {role ? roleLabels[role] : "Nội bộ"}
        </span>
        <span className="mx-1 hidden h-4 w-px bg-[var(--ps-edge)] md:block" aria-hidden="true" />
        <span className="hidden truncate text-[12px] text-[var(--ps-text-dim)] md:inline">{active?.label ?? ""}</span>

        <div className="ml-auto flex items-center gap-1.5">
          {role === "STAFF" ? (
            <Link href={ROUTES.staff.profile} title="Hồ sơ của tôi" className="ps-menu-item flex items-center gap-1.5 rounded-[3px] px-1.5 py-0.5">
              <ProfileBadge name={user?.fullName} />
            </Link>
          ) : (
            <span className="flex items-center gap-1.5 px-1.5 py-0.5">
              <ProfileBadge name={user?.fullName} />
            </span>
          )}
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="ps-menu-item flex items-center gap-1.5 rounded-[3px] px-2 py-1 text-[12px] disabled:opacity-50"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">{loggingOut ? "Đang thoát..." : "Đăng xuất"}</span>
          </button>
        </div>
        {logoutError && (
          <p role="alert" className="absolute right-2 top-11 z-50 rounded border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
            {logoutError}
          </p>
        )}
      </header>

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
            <div className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-black bg-primary text-sm font-black text-black shadow-[2px_2px_0_0_#000]">
              {user?.fullName?.trim().charAt(0)?.toUpperCase() || "L"}
            </div>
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
              <NavLink key={item.href} item={item} active={item === active} collapsed={collapsed} />
            ))}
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
          <div className={`mt-2.5 shrink-0 border-t-2 border-black pt-2.5 ${collapsed ? "flex justify-center" : ""}`}>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
              title={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
              className={`flex cursor-pointer items-center gap-2 border-2 border-black bg-white text-xs font-black uppercase tracking-wider text-black transition-all hover:bg-gray-50 hover:shadow-[2px_2px_0_0_#000] ${
                collapsed ? "h-9 w-9 justify-center" : "w-full px-3 py-2"
              }`}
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
