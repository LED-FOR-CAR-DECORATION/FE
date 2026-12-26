"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { designerCommissionPath, ROUTES, staffMessagesPath } from "@/config/routes";
import type { UserRole } from "@/features/auth/types";
import { listDeadlineAlerts } from "../services/management-commission.api";
import { alertKey, alertTime, alertTitle, newAlertsMessage, type DeadlineAlert } from "../deadlineAlerts";

const POLL_MS = 60_000;
const seenKey = (userId: string) => `deadline_alerts_seen_${userId}`;

function readSeen(userId: string): string[] {
  try {
    const value = JSON.parse(window.localStorage.getItem(seenKey(userId)) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function AlertLink({ role, alert, children, ...props }: {
  role: UserRole; alert: DeadlineAlert; children: React.ReactNode; className: string; onClick: () => void;
}) {
  if (role === "DESIGNER") return <Link href={designerCommissionPath(alert.commissionId)} {...props}>{children}</Link>;
  // Hai trang này chỉ đọc commissionId lúc mở trang, nên tải lại trang để luôn mở đúng yêu cầu.
  const href = role === "STAFF" ? staffMessagesPath(alert.commissionId) : `${ROUTES.manager.commissions}?commissionId=${alert.commissionId}`;
  return <a href={href} {...props}>{children}</a>;
}

/** Chuông trong menu nội bộ: nhắc họa sĩ trước hạn 24 giờ, báo nhân viên và quản lý khi yêu cầu trễ hạn. */
export default function DeadlineAlertBell({ role, userId, collapsed }: { role: UserRole; userId: string; collapsed: boolean }) {
  const [alerts, setAlerts] = useState<DeadlineAlert[]>([]);
  const [now, setNow] = useState(0);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<DeadlineAlert[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      if (document.visibilityState === "hidden") return;
      listDeadlineAlerts()
        .then(({ data }) => {
          if (!active) return;
          const rows = data ?? [];
          setAlerts(rows);
          setNow(Date.now());
          const seen = new Set(readSeen(userId));
          const fresh = rows.filter((row) => !seen.has(alertKey(row)));
          if (fresh.length > 0) setToast(fresh);
          try {
            window.localStorage.setItem(seenKey(userId), JSON.stringify(rows.map(alertKey)));
          } catch {
            // Không lưu được thì lần sau báo lại.
          }
        })
        .catch(() => {
          // Lỗi khi tải nền: giữ danh sách cũ và thử lại ở lượt sau.
        });
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [userId]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const show = () => { setToast([]); setOpen(true); };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-label={alerts.length > 0 ? `Thông báo hạn (${alerts.length})` : "Thông báo hạn"}
        title="Thông báo hạn"
        onClick={() => (open ? setOpen(false) : show())}
        className={`relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border-2 border-black text-black hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${open ? "bg-primary" : "bg-white"}`}
      >
        <Bell size={16} aria-hidden="true" />
        {alerts.length > 0 && (
          <span aria-hidden="true" className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center border-2 border-black bg-red-600 px-0.5 text-[11px] font-black leading-none text-white tabular-nums">
            {alerts.length}
          </span>
        )}
      </button>

      {open && (
        <div ref={panelRef} role="dialog" aria-label="Thông báo hạn"
          className={`fixed top-3 z-[80] flex max-h-[min(32rem,calc(100dvh-3rem))] w-[min(22rem,calc(100vw-5rem))] flex-col border-2 border-black bg-white shadow-[4px_4px_0_0_#000] ${collapsed ? "left-16" : "left-16 sm:left-62"}`}>
          <div className="flex shrink-0 items-center justify-between gap-2 border-b-2 border-black px-3 py-2">
            <h2 className="text-sm font-black text-black">Thông báo hạn</h2>
            <button type="button" onClick={() => setOpen(false)} aria-label="Đóng thông báo"
              className="flex h-8 w-8 cursor-pointer items-center justify-center hover:bg-gray-100"><X size={16} /></button>
          </div>
          {alerts.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm font-medium text-black/65">
              {role === "DESIGNER" ? "Không có bản vẽ nào sắp hoặc đã quá hạn." : "Không có yêu cầu nào quá hạn."}
            </p>
          ) : (
            <ul className="min-h-0 divide-y-2 divide-black/10 overflow-y-auto">
              {alerts.map((alert) => (
                <li key={alert.commissionId}>
                  <AlertLink role={role} alert={alert} onClick={() => setOpen(false)}
                    className="block px-3 py-2.5 hover:bg-[#eef8f0] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-black">
                    <span className="flex items-baseline justify-between gap-3 text-xs font-bold">
                      <span className={alert.overdue ? "text-red-700" : "text-amber-800"}>{alertTitle(alert)}</span>
                      <span className="shrink-0 tabular-nums text-black/70">{alertTime(alert.slaDueAt, now)}</span>
                    </span>
                    <span className="mt-0.5 block break-words text-sm font-bold text-black">{alert.title}</span>
                    <span className="block text-xs font-medium text-black/65">
                      #{alert.commissionId}{role !== "DESIGNER" && alert.designerName ? ` · Họa sĩ: ${alert.designerName}` : ""}
                    </span>
                  </AlertLink>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div aria-live="polite" className="pointer-events-none fixed bottom-10 right-4 z-[80] max-w-[calc(100vw-2rem)]">
        {toast.length > 0 && (
          <div className="pointer-events-auto flex w-80 max-w-full items-start gap-2 border-2 border-black bg-amber-200 p-3 shadow-[4px_4px_0_0_#000]">
            <Bell size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-bold text-black">{newAlertsMessage(toast)}</p>
              <button type="button" onClick={show} className="mt-1 min-h-8 cursor-pointer text-xs font-black underline">Xem thông báo</button>
            </div>
            <button type="button" onClick={() => setToast([])} aria-label="Đóng" className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center hover:bg-black/10"><X size={16} /></button>
          </div>
        )}
      </div>
    </>
  );
}
