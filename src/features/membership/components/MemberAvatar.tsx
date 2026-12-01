import { TIER_LABEL, type MemberTier } from "../tier";
import TierCrown from "./TierCrown";

interface MemberAvatarProps {
  initial: string;
  tier: MemberTier | null;
  /** Cạnh ô vuông, tính bằng px. */
  size: number;
  /** Tắt vương miện ở chỗ quá nhỏ (thanh trên cùng). */
  crown?: boolean;
  className?: string;
}

/** Ô chữ cái đầu tên; có bậc hội viên thì thêm khung chuyển động và vương miện. */
export default function MemberAvatar({ initial, tier, size, crown = true, className = "" }: MemberAvatarProps) {
  return (
    <span
      className={`mt-avatar ${className}`}
      data-tier={tier ?? undefined}
      style={{ "--mt-size": `${size}px` } as React.CSSProperties}
    >
      {tier && <span className="mt-ring" aria-hidden="true" />}
      <span className="mt-face" aria-hidden="true">{initial}</span>
      {tier && crown && <TierCrown tier={tier} />}
      {tier && <span className="sr-only">Hội viên bậc {TIER_LABEL[tier]}</span>}
    </span>
  );
}
