"use client";

import { useEffect, useState } from "react";
import { ClipboardCheck, Cpu } from "lucide-react";
import StoreModal from "@/features/store-listing/components/StoreModal";
import { useAdaptiveListRows } from "@/hooks/useAdaptiveListRows";
import type { LedInstanceItem } from "@/lib/api/ledInstances";

const STATUS_LABELS: Record<string, string> = {
  RETURNED: "Đã hoàn trả", IN_TRANSIT: "Đang vận chuyển", IN_STOCK: "Trong kho",
  DECOMMISSIONED: "Ngừng lưu hành", BOUND: "Đã kích hoạt", SOLD: "Đã bán",
};

export default function ReturnInspectionModal({ orderId, devices, damagedIds, onToggle, note, onNote, busy, error, onClose, onConfirm }: {
  orderId: string;
  devices: LedInstanceItem[];
  damagedIds: number[];
  onToggle: (id: number, damaged: boolean) => void;
  note: string;
  onNote: (note: string) => void;
  busy: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [page, setPage] = useState(0);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setCompact(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const { rows } = useAdaptiveListRows({ estimatedRowHeight: 100, chromeHeight: 500, minRows: 1, maxRows: 3, defaultRows: 2, strictViewportFit: true });
  const pageSize = compact ? 1 : rows;
  const pages = Math.max(1, Math.ceil(devices.length / pageSize));
  const currentPage = Math.min(page, pages - 1);
  return <StoreModal title={`Kiểm tra hàng hoàn · #ORD-${orderId}`} description="Đánh dấu tình trạng từng thiết bị trước khi giao lại hoặc hoàn tiền."
    icon={<ClipboardCheck size={20} />} size="lg" busy={busy} onClose={onClose}
    footer={<>
      <p className="mr-auto w-full text-xs font-bold sm:w-auto" role="status">{damagedIds.length} hư hỏng · {Math.max(0, devices.length - damagedIds.length)} nguyên vẹn</p>
      <button type="button" disabled={busy} onClick={onClose} className="btn-secondary px-3 py-2 text-xs">Đóng</button>
      <button type="button" disabled={busy} onClick={onConfirm} className="btn-primary flex items-center gap-1.5 px-3 py-2 text-xs"><ClipboardCheck size={14} />{busy ? "Đang xác nhận…" : "Xác nhận kiểm tra"}</button>
    </>}>
    <div className="space-y-3">
      <div className="grid gap-2 text-xs sm:grid-cols-2">
        <p className="border-2 border-black bg-primary/15 p-2.5"><strong>Nguyên vẹn:</strong> Giữ thiết bị gắn với đơn để giao lại.</p>
        <p className="border-2 border-black bg-red-50 p-2.5"><strong>Hư hỏng:</strong> Ngừng lưu hành và gỡ khỏi đơn để thay thiết bị khác.</p>
      </div>
      <section aria-label="Thiết bị cần kiểm tra" className="space-y-2">
        <p className="text-xs font-black uppercase">Thiết bị gắn với đơn ({devices.length})</p>
        {devices.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map((device) => {
          const damaged = damagedIds.includes(device.instanceId);
          return <article key={device.instanceId} className={`flex flex-col gap-2 border-2 border-black p-2.5 sm:flex-row sm:items-center sm:justify-between ${damaged ? "bg-red-50" : "bg-white"}`}>
            <div className="min-w-0 flex-1">
              <p className="flex items-start gap-1.5 text-xs font-bold"><Cpu size={14} className="mt-0.5 shrink-0" aria-hidden="true" /><span className="break-all font-mono">{device.serialNumber}</span></p>
              <p className="mt-0.5 break-words text-[11px] text-text-muted">{device.modelName || `Mẫu LED #${device.modelId}`} · {STATUS_LABELS[device.status] ?? "Chưa xác định"}</p>
              <p className="break-all font-mono text-[11px] text-text-muted">MAC: {device.macAddress || "Chưa có"}</p>
              {damaged && <p className="mt-1 text-[11px] font-semibold text-red-700">Sẽ ngừng lưu hành và gỡ khỏi đơn.</p>}
            </div>
            <fieldset disabled={busy} className="flex gap-1.5">
              <legend className="sr-only">Tình trạng {device.serialNumber}</legend>
              <button type="button" aria-pressed={!damaged} onClick={() => onToggle(device.instanceId, false)} className={`border-2 border-black px-2 py-2 text-xs font-bold ${!damaged ? "bg-primary" : "bg-white"}`}>Nguyên vẹn</button>
              <button type="button" aria-pressed={damaged} onClick={() => onToggle(device.instanceId, true)} className={`border-2 border-black px-2 py-2 text-xs font-bold ${damaged ? "bg-red-600 text-white" : "bg-white text-red-700"}`}>Hư hỏng</button>
            </fieldset>
          </article>;
        })}
        {devices.length === 0 && <p className="border-2 border-dashed border-black/40 p-3 text-xs text-text-muted">Không còn thiết bị gắn với đơn. Bạn có thể xác nhận để hoàn tất kiểm tra.</p>}
        {pages > 1 && <nav aria-label="Phân trang thiết bị hàng hoàn" className="flex items-center justify-between gap-2 border-t-2 border-black pt-2 text-xs">
          <button type="button" disabled={busy || currentPage === 0} onClick={() => setPage(currentPage - 1)} className="btn-secondary px-2 py-1 disabled:opacity-40">Trước</button>
          <span>Trang {currentPage + 1}/{pages}</span>
          <button type="button" disabled={busy || currentPage >= pages - 1} onClick={() => setPage(currentPage + 1)} className="btn-secondary px-2 py-1 disabled:opacity-40">Sau</button>
        </nav>}
      </section>
      <label className="block text-xs font-bold">Ghi chú (không bắt buộc)
        <textarea rows={2} maxLength={500} disabled={busy} value={note} onChange={(event) => onNote(event.target.value)} placeholder="Mô tả hư hỏng hoặc lưu ý khi kiểm tra…" className="mt-1 w-full border-2 border-black bg-gray-50 p-2 text-xs focus:bg-white" />
      </label>
      {error && <p role="alert" className="text-xs font-bold text-red-700">{error}</p>}
    </div>
  </StoreModal>;
}
