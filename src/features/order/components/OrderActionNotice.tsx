"use client";

import type { ReactNode } from "react";
import { CheckCircle2, X } from "lucide-react";

export interface OrderActionResult { title: string; detail?: string }

export default function OrderActionNotice({ notice, onClose, children }: {
  notice: OrderActionResult;
  onClose: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="neo-box-no-hover grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2.5 border-l-8 border-l-[#2d6a4f] bg-primary/25 px-4 py-3 text-xs text-black sm:text-sm">
      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-primary-ink" aria-hidden="true" />
      <div className="min-w-0 space-y-1">
        <p role="status" className="break-words font-bold">{notice.title}</p>
        {notice.detail && <details className="text-xs">
          <summary className="cursor-pointer font-semibold underline underline-offset-2">Chi tiết và bước tiếp theo</summary>
          <p className="mt-1 max-w-3xl whitespace-pre-wrap break-words leading-relaxed">{notice.detail}</p>
        </details>}
        {children}
      </div>
      <button type="button" onClick={onClose} className="btn-secondary shrink-0 p-1!" aria-label="Đóng thông báo"><X size={14} aria-hidden="true" /></button>
    </div>
  );
}
