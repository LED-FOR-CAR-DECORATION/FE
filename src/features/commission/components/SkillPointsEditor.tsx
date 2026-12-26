"use client";

import { Minus, Plus, Undo2 } from "lucide-react";
import type { DesignCriterion } from "../services/design-criteria.api";
import { changePoints, sameAllocation, spentPoints, type PointAllocation } from "../skillPoints";

const stepButton = "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border-2 border-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-35";

/** Bảng cộng điểm kỹ năng: mỗi ô là một điểm, không giới hạn mỗi kỹ năng. Chỉ bớt được điểm vừa cộng, chưa lưu. */
export default function SkillPointsEditor({ criteria, points, saved, total, onChange, disabled = false }: {
  criteria: DesignCriterion[];
  points: PointAllocation;
  /** Điểm đã lưu, không rút lại được. */
  saved: PointAllocation;
  /** Tổng số điểm họa sĩ có. */
  total: number;
  onChange: (points: PointAllocation) => void;
  disabled?: boolean;
}) {
  const spent = spentPoints(points);
  const remaining = Math.max(0, total - spent);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="flex items-center gap-3 text-sm font-bold text-black">
          <span className="flex h-12 min-w-12 items-center justify-center border-2 border-black bg-primary px-2 text-2xl font-black tabular-nums">{remaining}</span>
          <span>
            Điểm còn lại
            <span className="block text-xs font-medium text-black/65">Đã cộng {spent}/{total}</span>
          </span>
        </p>
        {!sameAllocation(points, saved) && (
          <button type="button" disabled={disabled} onClick={() => onChange(saved)}
            className="btn-secondary inline-flex min-h-10 items-center gap-1.5 px-3! py-1! text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50">
            <Undo2 size={14} aria-hidden="true" /> Bỏ điểm vừa cộng
          </button>
        )}
      </div>

      {spent > total && (
        <p role="alert" className="border-2 border-black bg-amber-100 px-3 py-2 text-xs font-bold text-black">
          Đang dùng quá {spent - total} điểm. Bạn cộng tiếp được khi có thêm điểm.
        </p>
      )}

      <ul className="divide-y-2 divide-black/10 border-t-2 border-black/10">
        {criteria.map(({ criterionId, name }) => {
          const value = points[criterionId] ?? 0;
          const locked = saved[criterionId] ?? 0;
          const added = Math.max(0, value - locked);
          const set = (wanted: number) => onChange(changePoints(points, criterionId, wanted, total, locked));
          return (
            <li key={criterionId} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="flex items-baseline justify-between gap-2 text-sm font-bold text-black">
                  <span className="min-w-0 break-words">{name}</span>
                  <span aria-live="polite" className="shrink-0 text-sm font-black tabular-nums">{value} điểm{added > 0 && <span className="text-primary-ink"> (+{added} mới)</span>}</span>
                </p>
                <div aria-hidden="true" className="flex min-h-3 flex-wrap gap-1">
                  {Array.from({ length: value }, (_, index) => (
                    <span key={index} className={`h-3 w-5 border-2 border-black ${index < locked ? "bg-primary" : "bg-amber-300"}`} />
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button type="button" disabled={disabled} onClick={() => set(value - 1)}
                  aria-label={`Bớt điểm vừa cộng cho ${name}`} className={`${stepButton} bg-white hover:bg-neutral-100 ${added > 0 ? "" : "invisible"}`}><Minus size={16} /></button>
                <button type="button" disabled={disabled || remaining === 0} onClick={() => set(value + 1)}
                  aria-label={`Cộng điểm ${name}`} className={`${stepButton} bg-primary hover:brightness-95`}><Plus size={16} /></button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
