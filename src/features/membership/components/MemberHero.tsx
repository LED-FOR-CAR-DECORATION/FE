import type { ReactNode } from "react";
import type { MemberTier } from "../tier";
import MemberAvatar from "./MemberAvatar";
import TierBackdrop from "./TierBackdrop";
import TierBadge from "./TierBadge";
import ProfileCover from "@/features/profile/components/ProfileCover";

interface MemberHeroProps {
  tier: MemberTier;
  name: string;
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
  /** Ảnh đại diện người dùng tự đặt. */
  avatarSrc?: string;
  /** Ảnh bìa người dùng tự đặt; có thì thay nền động của bậc. */
  coverSrc?: string;
}

export const initialOf = (name: string) => name.trim().charAt(0).toUpperCase() || "K";

/** Đầu trang của hội viên: thay dải tiêu đề thường, giữ nguyên tiêu đề, mô tả và nút của trang. */
export default function MemberHero({ tier, name, title, description, actions, avatarSrc, coverSrc }: MemberHeroProps) {
  return (
    <div className="mt-scene flex min-h-24 shrink-0 flex-wrap items-center gap-4 border-2 border-black px-4 pb-3 pt-6 shadow-[3px_3px_0_0_#000]">
      {coverSrc ? <ProfileCover src={coverSrc} fallback={<TierBackdrop tier={tier} />} /> : <TierBackdrop tier={tier} />}
      <div className="relative z-10 shrink-0">
        <MemberAvatar initial={initialOf(name)} tier={tier} size={56} src={avatarSrc} />
      </div>
      {/* basis-52: màn hẹp thì nút xuống dòng thay vì ép chữ thành cột. */}
      <div className="mt-on-backdrop relative z-10 min-w-0 flex-1 basis-52">
        <TierBadge tier={tier} />
        <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight sm:text-2xl">{title}</h1>
        <p className="text-xs font-semibold">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
