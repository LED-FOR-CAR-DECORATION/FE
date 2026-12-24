"use client";

import { designerFacts } from "../designerFacts";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { commissionErrorMessage, isRequestCancelled } from "../errors";
import { buildCommissionReassignment, canReassignCommission, canReassignDesigner } from "../reassignment";
import { listCommissionDesigners, reassignCommission, type CommissionManagementDetail, type DesignerOption } from "../services/management-commission.api";
import CommissionStaffPicker from "./CommissionStaffPicker";
import type { CommissionStaffOption } from "../staff-directory";

export default function CommissionReassignment({ detail, onChanged, defaultOpen = false }: {
  detail: CommissionManagementDetail; onChanged: () => void; defaultOpen?: boolean;
}) {
  const { user } = useAuth();
  const [staff, setStaff] = useState<CommissionStaffOption | null>(null);
  const staffId = staff ? String(staff.employeeId) : "";
  const [designerId, setDesignerId] = useState("");
  const [reason, setReason] = useState("");
  const [designers, setDesigners] = useState<DesignerOption[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const pending = useRef(false);
  const manager = user?.role === "MANAGER" || user?.role === "ADMIN";
  const designerAllowed = canReassignDesigner(detail);

  useEffect(() => {
    setStaff(null);
    setDesignerId("");
    setReason("");
    setNotice("");
    setError("");
  }, [detail.commissionId]);

  useEffect(() => {
    if (!manager || !designerAllowed) return;
    const query = listCommissionDesigners();
    let active = true;
    query.then(({ data }) => { if (active) setDesigners(data); })
      .catch((failure) => { if (active && !isRequestCancelled(failure)) setError("Không tải được danh sách họa sĩ. Có thể thử mở lại yêu cầu."); });
    return () => { active = false; query.cancel(); };
  }, [manager, designerAllowed, detail.commissionId]);

  if (!canReassignCommission(detail.status, user?.role)) return null;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current || (!staffId && !designerId) || !reason.trim()) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await reassignCommission(detail.commissionId, buildCommissionReassignment({ staffId, designerId, reason }, detail));
      setNotice("Đã cập nhật người phụ trách.");
      setStaff(null);
      setDesignerId("");
      setReason("");
      onChanged();
    } catch (failure) {
      setError(commissionErrorMessage(failure, "Không phân công lại được yêu cầu."));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return (
    <details open={defaultOpen || undefined} className="neo-box-no-hover bg-white p-4">
      <summary className="cursor-pointer text-xs font-black uppercase tracking-wider text-black">
        Đổi người phụ trách (Quản lý / Quản trị viên)
      </summary>
      <form onSubmit={submit} className="mt-3 space-y-3 text-xs">
        <fieldset disabled={busy} className="space-y-3">
          <p className="font-medium text-black/75">
            Nhân viên hiện tại: {detail.assignedStaffName || "Chưa phân công"}{detail.assignedStaffId != null ? ` (#${detail.assignedStaffId})` : ""}. Chọn người phụ trách mới; lý do được lưu nội bộ.
          </p>
          <CommissionStaffPicker value={staff} currentStaffId={detail.assignedStaffId} onChange={setStaff} />
          {designerAllowed && (
            <label className="block font-bold text-black">
              Họa sĩ mới
              <select
                value={designerId}
                onChange={(event) => setDesignerId(event.target.value)}
                className="mt-1 min-h-10 w-full border-2 border-black bg-white p-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="">Giữ họa sĩ hiện tại</option>
                {designers
                  .filter((item) => item.designerId !== detail.assignedDesignerId)
                  .map((item) => (
                    <option key={item.designerId} value={item.designerId}>
                      {item.fullName} (#{item.designerId}){item.criteria?.length ? ` · ${item.criteria.map((criterion) => `${criterion.name} ${criterion.points}`).join(", ")}` : ""} · {designerFacts(item, 0)}{item.lateFlags ? ` · trễ hạn ${item.lateFlags} lần` : ""}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <label className="block font-bold text-black">
            Lý do thay đổi
            <textarea
              required
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-1 w-full border-2 border-black bg-white p-2 text-sm font-normal focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
          <button
            type="submit"
            disabled={!reason.trim() || (!staffId && !designerId)}
            className="btn-primary px-4 py-2 text-xs font-black"
          >
            {busy ? "Đang lưu…" : "Lưu người phụ trách"}
          </button>
        </fieldset>
        {error && (
          <p role="alert" className="border-2 border-red-600 bg-red-50 px-3 py-2 font-bold text-red-700">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="border-2 border-black bg-primary/20 px-3 py-2 font-bold text-primary-ink">
            {notice}
          </p>
        )}
      </form>
    </details>
  );
}
