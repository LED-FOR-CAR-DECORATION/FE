"use client";

import { useSyncExternalStore } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useGallery } from "@/features/character/context/GalleryContext";
import { isCosmeticsHidden, setCosmeticsHidden, subscribeCosmetics } from "./storage";
import { highestTier, type MemberTier } from "./tier";

/** Công tắc "Hiển thị trang trí hội viên"; đổi ở một chỗ thì mọi vị trí cập nhật cùng lúc. */
export function useCosmeticsPreference() {
  const { user } = useAuth();
  const userId = user?.userId ?? "";
  const hidden = useSyncExternalStore(
    subscribeCosmetics,
    () => isCosmeticsHidden(userId),
    () => false,
  );
  return { enabled: !hidden, setEnabled: (enabled: boolean) => setCosmeticsHidden(userId, !enabled) };
}

/**
 * Bậc trang trí của khách đang đăng nhập; `null` khi không có gói, đã tắt trang trí hoặc không phải khách.
 * Dùng chung query gói hội viên (cache 60 giây) nên nhiều vị trí chỉ tốn một request.
 */
export function useMemberTier(): MemberTier | null {
  const { activeSubscriptions } = useGallery({ includeOwned: false });
  const { enabled } = useCosmeticsPreference();
  return enabled ? highestTier(activeSubscriptions) : null;
}
