"use client";

import type { MemberTier } from "../tier";
import { useTierLook } from "../useTierLook";
import TierCrown from "./TierCrown";

interface MemberAvatarProps {
  initial: string;
  tier: MemberTier | null;
  /** Cạnh ô vuông, tính bằng px. */
  size: number;
  /** Tắt vương miện ở chỗ quá nhỏ (thanh trên cùng). */
  crown?: boolean;
  className?: string;
  /** Vẽ bằng khung này thay vì khung đã cấu hình cho bậc (xem thử khi cấu hình). */
  frame?: MemberTier;
}

/** Ô chữ cái đầu tên; có bậc hội viên thì thêm khung chuyển động và vương miện. */
export default function MemberAvatar({ initial, tier, size, crown = true, className = "", frame }: MemberAvatarProps) {
  const look = useTierLook();
  const style = tier ? (frame ?? look.frame(tier)) : null;
  return (
    <span
      className={`mt-avatar ${className}`}
      data-tier={style ?? undefined}
      style={{ "--mt-size": `${size}px` } as React.CSSProperties}
    >
      {tier && <span className="mt-ring" aria-hidden="true" />}
      <span className="mt-face" aria-hidden="true">{initial}</span>
      {style && crown && <TierCrown tier={style} />}
      {tier && <span className="sr-only">Hội viên bậc {look.label(tier)}</span>}
    </span>
  );
}
