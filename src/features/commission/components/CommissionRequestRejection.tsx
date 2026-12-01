"use client";

import { useRef, useState, type FormEvent } from "react";
import { XCircle } from "lucide-react";
import { rejectCommission } from "../services/management-commission.api";
import { commissionErrorMessage } from "../errors";

export interface CommissionRequestRejectionProps {
  commissionId: number;
  disabled?: boolean;
  onChanged: () => void;
  onCancel?: () => void;
  onBusyChange?: (busy: boolean) => void;
}

export default function CommissionRequestRejection({
  commissionId,
  disabled = false,
  onChanged,
  onCancel,
  onBusyChange,
}: CommissionRequestRejectionProps) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current || disabled || !reason.trim()) return;
    pending.current = true;
    setBusy(true);
    onBusyChange?.(true);
    setError("");
    try {
      await rejectCommission(commissionId, reason.trim());
      setReason("");
      onChanged();
    } catch (failure) {
      setError(commissionErrorMessage(failure, "Không từ chối được yêu cầu."));
      onChanged();
    } finally {
      pending.current = false;
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  const isLocked = busy || disabled;

  return (
    <form
      onSubmit={submit}
      className="space-y-3 border-t-2 border-dashed border-black/30 pt-3 text-xs"
    >
      <label className="block font-black uppercase tracking-wider text-black">
        Lý do từ chối gửi cho khách
        <textarea
          required
          rows={3}
          maxLength={1000}
          disabled={isLocked}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Nhập lý do từ chối rõ ràng để khách hàng nắm được (ví dụ: thông số chưa phù hợp hoặc cần điều chỉnh mô tả)…"
          className="mt-1.5 w-full border-2 border-black bg-white p-2.5 text-sm font-normal normal-case tracking-normal text-black placeholder:text-black/45 focus:outline-none focus:ring-2 focus:ring-red-600 disabled:opacity-60"
        />
      </label>

      {error && (
        <p role="alert" className="border-2 border-red-600 bg-red-50 px-3 py-2 font-bold text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={isLocked || !reason.trim()}
          className="btn-danger inline-flex items-center gap-1.5 px-4 py-2 text-xs font-black whitespace-nowrap"
        >
          <XCircle className="h-4 w-4" aria-hidden="true" />
          {busy ? "Đang gửi…" : "Xác nhận từ chối"}
        </button>
        {onCancel && (
          <button
            type="button"
            disabled={isLocked}
            onClick={onCancel}
            className="btn-secondary px-4 py-2 text-xs font-bold whitespace-nowrap"
          >
            Hủy
          </button>
        )}
      </div>
    </form>
  );
}
