"use client";

import { useState } from "react";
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
  /** Ảnh đại diện; không có hoặc tải lỗi thì hiện chữ cái đầu. */
  src?: string;
}

/** Ô chữ cái đầu tên; có bậc hội viên thì thêm khung chuyển động và vương miện. */
export default function MemberAvatar({ initial, tier, size, crown = true, className = "", frame, src }: MemberAvatarProps) {
  const look = useTierLook();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  const style = tier ? (frame ?? look.frame(tier)) : null;
  return (
    <span
      className={`mt-avatar ${className}`}
      data-tier={style ?? undefined}
      style={{ "--mt-size": `${size}px` } as React.CSSProperties}
    >
      {tier && <span className="mt-ring" aria-hidden="true" />}
      <span className="mt-face" aria-hidden="true">
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- ảnh người dùng tải lên, nằm trên bucket lưu trữ
          <img src={src} alt="" onError={() => setFailedSrc(src ?? null)} />
        ) : (
          initial
        )}
      </span>
      {style && crown && <TierCrown tier={style} />}
      {tier && <span className="sr-only">Hội viên bậc {look.label(tier)}</span>}
    </span>
  );
}
