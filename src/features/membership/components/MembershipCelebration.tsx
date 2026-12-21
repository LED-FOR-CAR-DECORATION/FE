"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useGallery } from "@/features/character/context/GalleryContext";
import { markCelebrated, readCelebratedIds } from "../storage";
import { highestTier, isHigherTier, newActivations, planPerks, planTier } from "../tier";
import { useCosmeticsPreference } from "../useMemberTier";
import CelebrationScreen, { type CelebrationScreenProps } from "./CelebrationScreen";
import { initialOf } from "./MemberHero";

type Celebration = Omit<CelebrationScreenProps, "onClose" | "initial"> & { userId: string };

/** Đặt một lần ở root layout: lần đầu web thấy gói mới kích hoạt thì hiện màn ăn mừng. */
export default function MembershipCelebration() {
  const { user } = useAuth();
  const { activeSubscriptions } = useGallery({ includeOwned: false });
  const { enabled } = useCosmeticsPreference();
  const [celebration, setCelebration] = useState<Celebration | null>(null);
  const userId = user?.userId ?? "";

  useEffect(() => {
    if (!userId) return;
    const fresh = newActivations(activeSubscriptions, readCelebratedIds(userId), Date.now());
    if (fresh.length === 0) return;
    // Ghi nhận ngay lúc hiện để tải lại trang không lặp lại. Đã tắt trang trí thì ghi nhận mà không hiện.
    markCelebrated(userId, fresh.map((subscription) => subscription.subscriptionId));
    if (!enabled) return;
    const [plan] = fresh;
    const tier = planTier(plan);
    const current = highestTier(activeSubscriptions);
    setCelebration({
      userId,
      tier,
      planName: plan.planName || plan.planCode || "gói hội viên",
      perks: planPerks(plan),
      keptTier: current && isHigherTier(current, tier) ? current : undefined,
    });
  }, [userId, activeSubscriptions, enabled]);

  if (!celebration || celebration.userId !== userId) return null;
  const { userId: _owner, ...screen } = celebration;
  return (
    <CelebrationScreen {...screen} initial={initialOf(user?.fullName ?? "")} onClose={() => setCelebration(null)} />
  );
}
