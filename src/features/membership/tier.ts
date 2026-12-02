// Quy tắc trang trí hội viên. Chỉ gồm hàm thuần: bậc được suy từ quyền lợi gói, backend không lưu gì thêm.

export type MemberTier = "bronze" | "silver" | "gold" | "legend";

/** Xếp từ thấp đến cao. */
export const TIER_ORDER: readonly MemberTier[] = ["bronze", "silver", "gold", "legend"];

export const TIER_LABEL: Record<MemberTier, string> = {
  bronze: "ĐỒNG",
  silver: "BẠC",
  gold: "VÀNG",
  legend: "HUYỀN THOẠI",
};

/** Số mẫu chữ của tài khoản thường. */
const DEFAULT_MOBILE_PROFILES = 3;
const SILVER_MOBILE_PROFILES = 10;
export const CELEBRATION_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface PlanBenefits {
  allAccessCharacters?: boolean | null;
  maxCommissionRevisions?: number | null;
  maxMobileProfiles?: number | null;
}

export function planTier(plan: PlanBenefits): MemberTier {
  const profiles = Number(plan.maxMobileProfiles ?? DEFAULT_MOBILE_PROFILES);
  if (plan.allAccessCharacters) {
    const hasExtra = profiles > DEFAULT_MOBILE_PROFILES || Number(plan.maxCommissionRevisions ?? 0) > 0;
    return hasExtra ? "legend" : "gold";
  }
  return profiles >= SILVER_MOBILE_PROFILES ? "silver" : "bronze";
}

const rank = (tier: MemberTier) => TIER_ORDER.indexOf(tier);

export const isHigherTier = (tier: MemberTier, than: MemberTier) => rank(tier) > rank(than);

/** Bậc hiển thị: gói cao nhất đang có, không cộng dồn quyền lợi giữa các gói. */
export function highestTier(plans: readonly PlanBenefits[]): MemberTier | null {
  return plans.reduce<MemberTier | null>((best, plan) => {
    const tier = planTier(plan);
    return best === null || isHigherTier(tier, best) ? tier : best;
  }, null);
}

export function planPerks(plan: PlanBenefits): string[] {
  const profiles = Number(plan.maxMobileProfiles ?? DEFAULT_MOBILE_PROFILES);
  const revisions = Number(plan.maxCommissionRevisions ?? 0);
  return [
    plan.allAccessCharacters ? "Mở khóa toàn bộ thư viện nhân vật" : null,
    profiles > DEFAULT_MOBILE_PROFILES ? `${profiles} mẫu chữ trên ứng dụng điện thoại` : null,
    revisions > 0 ? `+${revisions} lượt sửa miễn phí mỗi đơn thiết kế riêng` : null,
  ].filter((perk): perk is string => perk !== null);
}

/** Gói kích hoạt trong 24 giờ mà trình duyệt chưa ăn mừng, xếp bậc cao nhất lên đầu. */
export function newActivations<T extends PlanBenefits & { subscriptionId: number; activatedAt: string }>(
  subscriptions: readonly T[],
  celebratedIds: readonly number[],
  now: number,
): T[] {
  return subscriptions
    .filter((subscription) => {
      const activatedAt = Date.parse(subscription.activatedAt);
      return (
        !Number.isNaN(activatedAt) &&
        now - activatedAt < CELEBRATION_WINDOW_MS &&
        !celebratedIds.includes(subscription.subscriptionId)
      );
    })
    .sort((first, second) => rank(planTier(second)) - rank(planTier(first)));
}
