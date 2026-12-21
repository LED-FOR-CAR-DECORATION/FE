"use client";

import { Check } from "lucide-react";
import type { DesignCriterion } from "../services/design-criteria.api";

/** Chọn nhiều tiêu chí trong danh sách dùng chung. */
export default function CriteriaPicker({ criteria, selected, onChange, disabled = false, max }: {
  criteria: DesignCriterion[];
  selected: number[];
  onChange: (criterionIds: number[]) => void;
  disabled?: boolean;
  /** Đủ số này thì chỉ bỏ chọn được. */
  max?: number;
}) {
  const full = max !== undefined && selected.length >= max;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {criteria.map(({ criterionId, name }) => {
        const checked = selected.includes(criterionId);
        return (
          <li key={criterionId} className="max-w-full">
            <button
              type="button"
              aria-pressed={checked}
              disabled={disabled || (full && !checked)}
              onClick={() => onChange(checked ? selected.filter((id) => id !== criterionId) : [...selected, criterionId])}
              className={`inline-flex min-h-8 max-w-full cursor-pointer items-center gap-1.5 border-2 border-black px-2.5 py-1 text-left text-xs font-bold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black disabled:cursor-not-allowed disabled:opacity-50 ${checked ? "bg-primary" : "bg-white hover:bg-neutral-100"}`}
            >
              {checked && <Check size={12} aria-hidden="true" className="shrink-0" />}
              <span className="min-w-0 break-words">{name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
