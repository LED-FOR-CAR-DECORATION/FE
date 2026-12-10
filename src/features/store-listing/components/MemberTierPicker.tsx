"use client";

import MemberAvatar from "@/features/membership/components/MemberAvatar";
import TierBadge from "@/features/membership/components/TierBadge";
import { TIER_ORDER, type MemberTier } from "@/features/membership/tier";
import { useTierLook } from "@/features/membership/useTierLook";

/**
 * Chọn hạng hội viên cho gói. `value` null = tự động theo quyền lợi (`autoTier`).
 * Khung và tên lấy theo cấu hình hạng hiện tại.
 */
export default function MemberTierPicker({
  value,
  onChange,
  autoTier,
}: {
  value: MemberTier | null;
  onChange: (tier: MemberTier | null) => void;
  autoTier: MemberTier;
}) {
  const look = useTierLook();
  const shown = value ?? autoTier;
  const options: { tier: MemberTier | null; label: string }[] = [
    { tier: null, label: `Tự động (${look.label(autoTier)})` },
    ...TIER_ORDER.map((tier) => ({ tier, label: look.label(tier) })),
  ];

  return (
    <div className="border-2 border-black bg-white p-4 shadow-[2px_2px_0_0_#000]">
      <p className="mb-1 text-xs font-black uppercase tracking-wider text-black">Hạng hội viên</p>
      <p className="mb-3 text-[11px] font-medium text-text-muted">
        Quyết định khung avatar và huy hiệu khách nhận được. &quot;Tự động&quot; xếp hạng theo quyền lợi của gói.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Hạng hội viên">
          {options.map((option) => {
            const selected = option.tier === value;
            return (
              <button
                key={option.tier ?? "auto"}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange(option.tier)}
                className={`border-2 border-black px-2.5 py-1.5 text-[11px] font-black uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                  selected ? "bg-primary/40 shadow-[2px_2px_0_0_#000]" : "bg-gray-50 hover:bg-primary/15"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 pt-3" aria-hidden="true">
          <MemberAvatar initial="K" tier={shown} size={40} />
          <TierBadge tier={shown} />
        </div>
      </div>
    </div>
  );
}
