"use client";

import NeoDialog from "@/components/ui/NeoDialog";
import type { MemberTier } from "../tier";
import { useTierLook } from "../useTierLook";
import MemberAvatar from "./MemberAvatar";
import { initialOf } from "./MemberHero";
import TierBackdrop from "./TierBackdrop";
import TierBadge from "./TierBadge";

interface TierPreviewDialogProps {
  tier: MemberTier;
  planName: string;
  /** Tên khách để xem thử; chưa đăng nhập thì để trống. */
  userName?: string;
  onClose: () => void;
}

export default function TierPreviewDialog({ tier, planName, userName, onClose }: TierPreviewDialogProps) {
  const name = userName?.trim() || "Tên của bạn";
  const look = useTierLook();
  return (
    <NeoDialog
      title={`Trang trí bậc ${look.label(tier)}`}
      description={`Bạn sẽ nhận được khi kích hoạt ${planName}. Nếu đang có gói bậc cao hơn, bạn vẫn giữ trang trí bậc cao hơn.`}
      onClose={onClose}
    >
      <div className="mt-scene flex flex-col items-center gap-3 border-2 border-black px-4 pb-5 pt-14">
        <TierBackdrop tier={tier} />
        <MemberAvatar initial={initialOf(name)} tier={tier} size={88} />
        <p className="mt-on-backdrop text-center text-xl font-black uppercase">{name}</p>
        <TierBadge tier={tier} />
      </div>
    </NeoDialog>
  );
}
