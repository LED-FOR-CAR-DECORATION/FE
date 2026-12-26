"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, Search } from "lucide-react";
import { listManagedUsers } from "@/lib/api/users";
import { commissionStaffOptions, type CommissionStaffOption } from "../staff-directory";

export default function CommissionStaffPicker({ value, currentStaffId, onChange }: {
  value: CommissionStaffOption | null;
  currentStaffId?: number | null;
  onChange: (value: CommissionStaffOption | null) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<{ items: CommissionStaffOption[]; hasNext: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setResult(null);
    setError("");
    const timer = window.setTimeout(() => {
      listManagedUsers({ role: "STAFF", active: true, page, size: 5, search }, controller.signal)
        .then((response) => {
          if (!active) return;
          const items = commissionStaffOptions(response.items, currentStaffId);
          setResult({ items, hasNext: response.meta.hasNext });
          if (response.items.some((item) => item.employeeId == null)) {
            setError("Một số nhân viên chưa thể chọn. Vui lòng thử lại sau.");
          }
        })
        .catch(() => { if (active) setError("Không tải được danh sách nhân viên. Vui lòng thử lại."); })
        .finally(() => { if (active) setLoading(false); });
    }, 250);
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [open, search, page, currentStaffId, retry]);

  return (
    <div className="space-y-1" onKeyDown={(event) => { if (open && event.key === "Escape") { event.stopPropagation(); close(); } }}>
      <span id={`${id}-label`} className="block font-bold text-black">Nhân viên mới</span>
      <button ref={trigger} type="button" aria-labelledby={`${id}-label ${id}-value`} aria-expanded={open} aria-controls={`${id}-options`}
        onClick={() => setOpen((current) => !current)} className="flex min-h-11 w-full items-center justify-between gap-2 border-2 border-black bg-white p-2 text-left text-sm">
        <span id={`${id}-value`} className="min-w-0 break-words">{value ? `${value.name} (#${value.employeeId})` : "Giữ nhân viên hiện tại"}</span>
        <ChevronDown size={16} aria-hidden="true" className="shrink-0" />
      </button>
      {open && <div id={`${id}-options`} className="border-2 border-black bg-white p-2">
        <label className="flex items-center gap-2 border-2 border-black p-2">
          <Search size={16} aria-hidden="true" />
          <input autoFocus value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }}
            aria-label="Tìm nhân viên theo tên hoặc email" placeholder="Tìm theo tên hoặc email…" className="min-w-0 w-full bg-transparent text-sm outline-none" />
        </label>
        <button type="button" onClick={() => { onChange(null); close(); }} className="mt-1 flex min-h-11 w-full items-center gap-2 p-2 text-left font-semibold hover:bg-primary/15">
          {!value && <Check size={14} aria-hidden="true" />} Giữ nhân viên hiện tại
        </button>
        <div aria-live="polite" aria-busy={loading}>
          {loading ? <p className="flex min-h-11 items-center gap-2 p-2"><Loader2 size={16} className="animate-spin" aria-hidden="true" />Đang tìm nhân viên…</p> :
            result?.items.map((item) => <button key={item.employeeId} type="button" onClick={() => { onChange(item); close(); }}
              className="flex min-h-11 w-full items-center justify-between gap-2 border-t border-black/15 p-2 text-left hover:bg-primary/15 focus-visible:bg-primary/15">
              <span className="min-w-0"><span className="block break-words font-bold">{item.name}</span><span className="block break-all text-[11px] text-text-muted">{item.email} · #{item.employeeId}</span></span>
              {value?.employeeId === item.employeeId && <Check size={14} aria-hidden="true" className="shrink-0" />}
            </button>)}
          {!loading && result?.items.length === 0 && !error && <p className="p-2 text-text-muted">Không có nhân viên khác phù hợp trên trang này.</p>}
        </div>
        {error && <p role="alert" className="p-2 text-red-700">{error} <button type="button" onClick={() => setRetry((count) => count + 1)} className="font-bold underline">Thử lại</button></p>}
        <div className="mt-1 flex items-center justify-between gap-2 border-t-2 border-black pt-2">
          <button type="button" disabled={loading || page === 0} onClick={() => setPage((count) => count - 1)} className="btn-secondary px-2 py-1 disabled:opacity-40">Trước</button>
          <span>Trang {page + 1}</span>
          <button type="button" disabled={loading || !result?.hasNext} onClick={() => setPage((count) => count + 1)} className="btn-secondary px-2 py-1 disabled:opacity-40">Sau</button>
        </div>
      </div>}
    </div>
  );
}
