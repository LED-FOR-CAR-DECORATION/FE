"use client";

import { useEffect, useState } from "react";
import { formatCommissionDate } from "../config/statusMeta";
import { commissionDeadlineState, commissionSlaLabels } from "../deadline";

export default function CommissionDeadline({ dueAt, overdue = false, status }: { dueAt?: string | null; overdue?: boolean; status?: string }) {
  const [now, setNow] = useState<number | null>(null);
  const valid = !!dueAt && Number.isFinite(Date.parse(dueAt));
  useEffect(() => {
    if (!valid) return;
    const update = () => { if (document.visibilityState !== "hidden") setNow(Date.now()); };
    update();
    const timer = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [valid, dueAt]);
  if (!valid) return <span className="mt-1 block text-[10px] text-text-muted">Chưa có hạn xử lý</span>;
  const state = now === null ? null : commissionDeadlineState(dueAt, now);
  const late = overdue || state?.overdue;
  return (
    <span className={`mt-1 block text-[10px] font-semibold tabular-nums ${late ? "text-red-700" : "text-text-muted"}`}>
      <span className="block">{commissionSlaLabels(status).deadline}: <time dateTime={dueAt!}>{formatCommissionDate(dueAt, true)}</time></span>
      <span className="block font-bold">{overdue && !state?.overdue ? commissionSlaLabels(status).overdue : state?.label ?? "Đang tính thời gian còn lại…"}</span>
    </span>
  );
}
