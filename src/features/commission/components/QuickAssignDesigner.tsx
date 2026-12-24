"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, UserCheck } from "lucide-react";
import { commissionErrorMessage, isRequestCancelled } from "../errors";
import { listDesignCriteria, MAX_ASSIGNMENT_CRITERIA, type DesignCriterion } from "../services/design-criteria.api";
import { assignCommissionDesigner, listCommissionDesigners, type DesignerOption } from "../services/management-commission.api";
import AssignDesignerModal, { type AssignDesignerModalProps } from "./AssignDesignerModal";
import CriteriaPicker from "./CriteriaPicker";
import DesignerMatch from "./DesignerMatch";

const SUGGESTION_COUNT = 3;

/** Phân công ngay trong thanh bên của phòng chat: chọn tiêu chí, gán một trong ba họa sĩ khớp nhất. */
export default function QuickAssignDesigner({ commission, lockedReason, onAssigned }: {
  commission: AssignDesignerModalProps["commission"];
  lockedReason?: string;
  onAssigned: () => void;
}) {
  const [criteria, setCriteria] = useState<DesignCriterion[]>([]);
  const [criterionIds, setCriterionIds] = useState<number[]>([]);
  const [designers, setDesigners] = useState<DesignerOption[] | null>(null);
  const [assigningId, setAssigningId] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const pending = useRef(false);

  useEffect(() => {
    let active = true;
    const query = listDesignCriteria();
    // Không tải được tiêu chí thì vẫn gán được; danh sách khi đó xếp theo số việc rồi tỉ lệ đúng hạn.
    query.then(({ data }) => { if (active) setCriteria(data ?? []); }).catch(() => {});
    return () => { active = false; query.cancel(); };
  }, []);

  useEffect(() => {
    let active = true;
    const query = listCommissionDesigners({ criterionIds, page: 0, size: SUGGESTION_COUNT });
    query
      .then(({ data }) => {
        if (!active) return;
        setDesigners(data ?? []);
        setError("");
      })
      .catch((failure) => {
        if (active && !isRequestCancelled(failure)) setError(commissionErrorMessage(failure, "Không tải được danh sách họa sĩ."));
      });
    return () => { active = false; query.cancel(); };
  }, [criterionIds, reload]);

  async function assign(designer: DesignerOption) {
    if (pending.current) return;
    pending.current = true;
    setAssigningId(designer.designerId);
    setError("");
    try {
      await assignCommissionDesigner(commission.commissionId, designer.designerId, criterionIds);
      onAssigned();
    } catch (failure) {
      setError(commissionErrorMessage(failure, "Không phân công được họa sĩ."));
    } finally {
      pending.current = false;
      setAssigningId(null);
    }
  }

  const locked = Boolean(lockedReason) || assigningId !== null;

  return (
    <section aria-label="Phân công họa sĩ" className="space-y-3 border-2 border-black bg-white p-3 shadow-[3px_3px_0_0_#000]">
      <div>
        <h4 className="flex items-center gap-1.5 text-sm font-black text-black"><UserCheck size={15} aria-hidden="true" /> Phân công họa sĩ</h4>
        <p className="mt-0.5 text-text-muted">Khách đã thanh toán. Gợi ý theo kỹ năng, số việc đang làm và tỉ lệ đúng hạn. Họa sĩ có 2 ngày để vẽ từ lúc được gán.</p>
      </div>

      {lockedReason && <p role="note" className="border-2 border-black bg-amber-100 px-2.5 py-2 font-bold text-black">{lockedReason}</p>}

      {criteria.length > 0 && (
        <CriteriaPicker criteria={criteria} selected={criterionIds} onChange={setCriterionIds} disabled={locked} max={MAX_ASSIGNMENT_CRITERIA} />
      )}

      {error && (
        <p role="alert" className="flex items-center justify-between gap-2 border-2 border-red-600 bg-red-50 px-2.5 py-2 font-bold text-red-700">
          {error}
          <button type="button" className="shrink-0 cursor-pointer underline" onClick={() => setReload((value) => value + 1)}>Tải lại</button>
        </p>
      )}

      {designers === null ? (
        !error && <p role="status" className="flex items-center gap-2 font-semibold text-text-muted"><Loader2 size={14} className="animate-spin" /> Đang tải họa sĩ…</p>
      ) : designers.length === 0 ? (
        <p className="font-semibold text-text-muted">Chưa có họa sĩ đang hoạt động.</p>
      ) : (
        <ul className="divide-y-2 divide-black/10 border-y-2 border-black/10">
          {designers.map((designer) => (
            <li key={designer.designerId} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0">
                <span className="block break-words font-black text-black">{designer.fullName}</span>
                <DesignerMatch designer={designer} requested={criterionIds.length} />
              </span>
              <button type="button" disabled={locked} onClick={() => void assign(designer)} aria-label={`Gán ${designer.fullName}`}
                className="btn-primary min-h-9 shrink-0 px-3! py-1! text-xs font-black disabled:opacity-50">
                {assigningId === designer.designerId ? "Đang gán…" : "Gán"}
              </button>
            </li>
          ))}
        </ul>
      )}

      <button type="button" disabled={locked} onClick={() => setShowAll(true)}
        className="cursor-pointer font-black text-primary-ink underline hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-50">
        Xem tất cả họa sĩ
      </button>
      {showAll && (
        <AssignDesignerModal commission={commission} initialCriterionIds={criterionIds} onClose={() => setShowAll(false)} onAssigned={onAssigned} />
      )}
    </section>
  );
}
