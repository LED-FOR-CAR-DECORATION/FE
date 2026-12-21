"use client";

import { Minus, Plus } from "lucide-react";
import type { DesignCriterion } from "../services/design-criteria.api";
import { changePoints, MAX_POINTS_PER_CRITERION, spentPoints, type PointAllocation } from "../skillPoints";

const LEVELS = Array.from({ length: MAX_POINTS_PER_CRITERION }, (_, index) => index + 1);
const stepButton = "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border-2 border-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-35";

/** Bảng cộng điểm kỹ năng: mỗi tiêu chí một thanh 10 nấc với nút − / +. */
export default function SkillPointsEditor({ criteria, points, total, onChange, disabled = false }: {
  criteria: DesignCriterion[];
  points: PointAllocation;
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
        <button type="button" disabled={disabled || spent === 0} onClick={() => onChange({})}
          className="btn-secondary min-h-10 px-3! py-1! text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50">
          Rút hết điểm
        </button>
      </div>

      {spent > total && (
        <p role="alert" className="border-2 border-black bg-amber-100 px-3 py-2 text-xs font-bold text-black">
          Đang dùng quá {spent - total} điểm. Hãy rút bớt trước khi lưu.
        </p>
      )}

      <ul className="divide-y-2 divide-black/10 border-t-2 border-black/10">
        {criteria.map(({ criterionId, name }) => {
          const value = points[criterionId] ?? 0;
          const set = (wanted: number) => onChange(changePoints(points, criterionId, wanted, total));
          return (
            <li key={criterionId} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="flex items-baseline justify-between gap-2 text-sm font-bold text-black">
                  <span className="min-w-0 break-words">{name}</span>
                  <span aria-live="polite" className="shrink-0 text-xs font-black tabular-nums">{value}/{MAX_POINTS_PER_CRITERION}</span>
                </p>
                <div aria-hidden="true" className="flex gap-0.5">
                  {LEVELS.map((level) => (
                    <span key={level} className={`h-3 flex-1 border-2 border-black transition-colors ${level <= value ? "bg-primary" : "bg-white"}`} />
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button type="button" disabled={disabled || value === 0} onClick={() => set(value - 1)}
                  aria-label={`Bớt điểm ${name}`} className={`${stepButton} bg-white hover:bg-neutral-100`}><Minus size={16} /></button>
                <button type="button" disabled={disabled || remaining === 0 || value >= MAX_POINTS_PER_CRITERION} onClick={() => set(value + 1)}
                  aria-label={`Cộng điểm ${name}`} className={`${stepButton} bg-primary hover:brightness-95`}><Plus size={16} /></button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
