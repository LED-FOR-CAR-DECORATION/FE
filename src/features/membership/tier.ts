// Quy tắc trang trí hội viên. Chỉ gồm hàm thuần: bậc lấy theo hạng quản lý chọn cho gói, chưa chọn thì suy từ quyền lợi.

export type MemberTier = "bronze" | "silver" | "gold" | "legend";

/** Xếp từ thấp đến cao. */
export const TIER_ORDER: readonly MemberTier[] = ["bronze", "silver", "gold", "legend"];

export const TIER_LABEL: Record<MemberTier, string> = {
  bronze: "ĐỒNG",
  silver: "BẠC",
  gold: "VÀNG",
  legend: "HUYỀN THOẠI",
};

/** Số mẫu chữ & bản DIY của tài khoản thường. */
const DEFAULT_MOBILE_PROFILES = 3;
const DEFAULT_DIY_DESIGNS = 3;
const SILVER_MOBILE_PROFILES = 10;
const LEGEND_MOBILE_PROFILES = 20;
const LEGEND_COMMISSION_REVISIONS = 10;
export const CELEBRATION_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface PlanBenefits {
  /** Hạng quản lý chọn cho gói ("GOLD"...); trống thì suy từ quyền lợi. */
  memberTier?: string | null;
  allAccessCharacters?: boolean | null;
  maxCommissionRevisions?: number | null;
  maxMobileProfiles?: number | null;
  maxDiyDesigns?: number | null;
}

export function planTier(plan: PlanBenefits): MemberTier {
  const chosen = plan.memberTier?.toLowerCase() as MemberTier | undefined;
  if (chosen && TIER_ORDER.includes(chosen)) return chosen;
  return benefitTier(plan);
}

/** Bậc suy từ quyền lợi, dùng khi gói chưa được gán hạng. */
export function benefitTier(plan: PlanBenefits): MemberTier {
  const profiles = Number(plan.maxMobileProfiles ?? DEFAULT_MOBILE_PROFILES);
  const diy = Number(plan.maxDiyDesigns ?? DEFAULT_DIY_DESIGNS);
  const revisions = Number(plan.maxCommissionRevisions ?? 0);
  if (
    profiles >= LEGEND_MOBILE_PROFILES ||
    diy >= LEGEND_MOBILE_PROFILES ||
    revisions >= LEGEND_COMMISSION_REVISIONS
  ) {
    return "legend";
  }
  if (profiles >= SILVER_MOBILE_PROFILES || diy >= SILVER_MOBILE_PROFILES) {
    return "silver";
  }
  return "bronze";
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
  const diy = Number(plan.maxDiyDesigns ?? DEFAULT_DIY_DESIGNS);
  const revisions = Number(plan.maxCommissionRevisions ?? 0);
  return [
    profiles > DEFAULT_MOBILE_PROFILES ? `${profiles} mẫu chữ trên ứng dụng điện thoại` : null,
    diy > DEFAULT_DIY_DESIGNS ? `${diy} bản DIY tự vẽ trên ứng dụng điện thoại` : null,
    revisions > 0 ? `+${revisions} lượt sửa miễn phí mỗi đơn thiết kế riêng` : null,
  ].filter((perk): perk is string => perk !== null);
}

/** Kèm thời điểm kích hoạt vì mã gói đếm lại từ 1 khi database được tạo lại. */
export const activationKey = (subscription: { subscriptionId: number; activatedAt: string }) =>
  `${subscription.subscriptionId}@${Date.parse(subscription.activatedAt)}`;

/** Gói kích hoạt trong 24 giờ mà trình duyệt chưa ăn mừng, xếp bậc cao nhất lên đầu. */
export function newActivations<T extends PlanBenefits & { subscriptionId: number; activatedAt: string }>(
  subscriptions: readonly T[],
  celebratedKeys: readonly string[],
  now: number,
): T[] {
  return subscriptions
    .filter((subscription) => {
      const activatedAt = Date.parse(subscription.activatedAt);
      return (
        !Number.isNaN(activatedAt) &&
        now - activatedAt < CELEBRATION_WINDOW_MS &&
        !celebratedKeys.includes(activationKey(subscription))
      );
    })
    .sort((first, second) => rank(planTier(second)) - rank(planTier(first)));
}
