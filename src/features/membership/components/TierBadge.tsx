"use client";

import type { MemberTier } from "../tier";
import { useTierLook } from "../useTierLook";

export default function TierBadge({
  tier,
  className = "",
  frame,
  label,
}: {
  tier: MemberTier;
  className?: string;
  /** Ghi đè khung / tên đã cấu hình (xem thử khi cấu hình). */
  frame?: MemberTier;
  label?: string;
}) {
  const look = useTierLook();
  return (
    <span className={`mt-badge ${className}`} data-tier={frame ?? look.frame(tier)}>
      {label ?? look.label(tier)}
    </span>
  );
}
