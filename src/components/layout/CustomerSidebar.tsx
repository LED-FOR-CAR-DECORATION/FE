"use client";

import { useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  ClipboardList,
  Crown,
  Edit2,
  Image as ImageIcon,
  MessageCircle,
  PencilRuler,
  ShieldCheck,
  User,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES } from "@/config/routes";
import MemberAvatar from "@/features/membership/components/MemberAvatar";
import { initialOf } from "@/features/membership/components/MemberHero";
import TierBackdrop from "@/features/membership/components/TierBackdrop";
import TierBadge from "@/features/membership/components/TierBadge";
import { useMemberTier } from "@/features/membership/useMemberTier";
import ProfileCover from "@/features/profile/components/ProfileCover";

export default function CustomerSidebar() {
  const { user } = useAuth();
  const pathname = usePathname() ?? "";
  const memberTier = useMemberTier();

  const displayName = user?.fullName ?? "Khách hàng";
  const avatarInitial = initialOf(displayName);

  const isAccountActive = pathname === ROUTES.profile.root;
  const isOrdersActive = pathname.startsWith(ROUTES.profile.orders);
  const isSubscriptionActive = pathname.startsWith(ROUTES.profile.subscriptions);
  const isGalleryActive = pathname.startsWith(ROUTES.profile.gallery);
  const isWarrantyActive = pathname.startsWith(ROUTES.profile.warranty);
  const isCommissionActive =
    pathname.startsWith(ROUTES.profile.commissions) || pathname.startsWith(ROUTES.commissionsArea);
  const isMessagesActive = pathname.startsWith(ROUTES.messages);

  const navItems = [
    {
      href: ROUTES.profile.root,
      label: "Tài khoản của tôi",
      active: isAccountActive,
      icon: <User size={16} className={isAccountActive ? "text-black" : "text-primary-ink"} />,
    },
    {
      href: ROUTES.profile.orders,
      label: "Lịch sử đơn mua",
      active: isOrdersActive,
      icon: <ClipboardList size={16} className={isOrdersActive ? "text-black" : "text-primary-ink"} />,
    },
    {
      href: ROUTES.profile.subscriptions,
      label: "Gói hội viên",
      active: isSubscriptionActive,
      icon: <Crown size={16} className={isSubscriptionActive ? "text-black" : "text-primary-ink"} />,
    },
    {
      href: ROUTES.profile.gallery,
      label: "Thư viện nhân vật",
      active: isGalleryActive,
      icon: <ImageIcon size={16} className={isGalleryActive ? "text-black" : "text-primary-ink"} />,
    },
    {
      href: ROUTES.profile.warranty,
      label: "Bảo hành thiết bị",
      active: isWarrantyActive,
      icon: <ShieldCheck size={16} className={isWarrantyActive ? "text-black" : "text-primary-ink"} />,
    },
    {
      href: ROUTES.profile.commissions,
      label: "Yêu cầu thiết kế",
      active: isCommissionActive,
      icon: <PencilRuler size={16} className={isCommissionActive ? "text-black" : "text-primary-ink"} />,
    },
    {
      href: ROUTES.messages,
      label: "Hộp thư tin nhắn",
      active: isMessagesActive,
      icon: <MessageCircle size={16} className={isMessagesActive ? "text-black" : "text-primary-ink"} />,
    },
  ];

  const [failedCoverSrc, setFailedCoverSrc] = useState<string | null>(null);
  const coverVisible = Boolean(user?.coverUrl && failedCoverSrc !== user.coverUrl);
  const hasBackdrop = Boolean(memberTier || coverVisible);

  return (
    <aside className="neo-box-no-hover w-full shrink-0 bg-white p-4 lg:w-60">
      {/* User Info */}
      <div
        className={
          hasBackdrop
            ? "mt-scene flex items-center gap-3 border-2 border-black px-3 pb-3 pt-6"
            : "flex items-center gap-3 border-b-2 border-black pb-4"
        }
      >
        {coverVisible && user?.coverUrl ? (
          <ProfileCover
            src={user.coverUrl}
            fallback={memberTier ? <TierBackdrop tier={memberTier} /> : null}
            onLoadError={(url) => setFailedCoverSrc(url)}
          />
        ) : (
          memberTier && <TierBackdrop tier={memberTier} />
        )}
        <div className="relative z-10 shrink-0">
          {memberTier ? (
            <MemberAvatar initial={avatarInitial} tier={memberTier} size={44} src={user?.avatarUrl} />
          ) : (
            <MemberAvatar initial={avatarInitial} tier={null} size={44} className="shadow-[2px_2px_0_0_#000]" src={user?.avatarUrl} />
          )}
        </div>
        <div className={`relative z-10 min-w-0 ${hasBackdrop ? "mt-on-backdrop" : ""}`}>
          <p className={`truncate text-xs font-black uppercase ${hasBackdrop ? "" : "text-black"}`}>
            {displayName}
          </p>
          {memberTier && <TierBadge tier={memberTier} />}
          <Link
            href={ROUTES.profile.root}
            className={`cursor-pointer mt-0.5 flex w-fit items-center gap-1 text-[11px] font-bold hover:underline ${hasBackdrop ? "" : "text-text-muted hover:text-primary-ink"
              }`}
          >
            <Edit2 size={11} /> Sửa hồ sơ
          </Link>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="mt-4 flex flex-row gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1.5 lg:overflow-visible no-scrollbar">
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`cursor-pointer flex shrink-0 items-center gap-2.5 border-2 px-3 py-2 text-xs font-black uppercase tracking-wider transition-all ${item.active
                ? "border-black bg-primary text-black shadow-[2px_2px_0_0_#000]"
                : "border-transparent text-text-main hover:border-black hover:bg-gray-50"
              }`}
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}
