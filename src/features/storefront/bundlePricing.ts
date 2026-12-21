import type { BundleDetail, BundleItemDetail } from "@/api_client";
import type { CustomerGalleryItem } from "@/lib/api/customerCharacters";

export interface BundlePricingBreakdown {
  /** Total retail value of all items in the bundle. */
  originalPrice: number;
  /** Standard bundle selling price before owned-item deductions. */
  bundlePrice: number;
  /** Personalized price after proportionally deducting permanently owned characters. */
  effectivePrice: number;
  /** Additional amount deducted from `bundlePrice` because of permanently owned characters. */
  ownedDeduction: number;
  /** Total savings vs buying the remaining unowned items individually. */
  remainingSavings: number;
  /** Retail sum of the items the customer does NOT yet own (all LEDs + unowned characters). */
  remainingOriginalPrice: number;
  /** Standard bundle discount percentage vs originalPrice. */
  bundleDiscountPercent: number;
  /** Whether the bundle includes at least one physical LED item. */
  hasLed: boolean;
  /** Total number of character line items in the bundle. */
  totalCharacterCount: number;
  /** Number of character line items already permanently owned by the customer. */
  ownedCharacterCount: number;
  /** True only when the bundle has NO physical LED and ALL characters are permanently owned. */
  isFullyOwned: boolean;
  /** Check helper for whether a specific bundle item is permanently owned (never true for LEDs). */
  isItemPermanentlyOwned: (item: BundleItemDetail) => boolean;
}

/** Exact positive HALF_UP integer proration matching Java BigDecimal.multiply().divide(..., 0, RoundingMode.HALF_UP). */
function prorateHalfUp(price: number, remainingWeight: number, totalWeight: number): number {
  if (
    !Number.isFinite(price) ||
    !Number.isFinite(remainingWeight) ||
    !Number.isFinite(totalWeight) ||
    price <= 0 ||
    remainingWeight <= 0 ||
    totalWeight <= 0
  ) {
    return 0;
  }
  const zero = BigInt(0);
  const two = BigInt(2);
  const p = BigInt(Math.round(price * 100));
  const rem = BigInt(Math.round(remainingWeight * 100));
  const tot = BigInt(Math.round(totalWeight * 100));
  const den = tot * BigInt(100);
  if (den <= zero) return 0;
  const num = p * rem;
  return Number((two * num + den) / (two * den));
}

/**
 * Computes Complete-Your-Bundle pricing (Steam model):
 * - Only permanently owned characters (NOT temporary All-Access subscription unlocks) are deducted.
 * - Physical LED items are never deducted.
 * - Keeps the exact bundle discount ratio on all remaining unowned items, rounded HALF_UP to whole VND.
 */
export function computeBundlePricing(
  bundleDetails: BundleDetail | null | undefined,
  bundlePrice: number,
  ownedCharacters: CustomerGalleryItem[],
): BundlePricingBreakdown {
  const safeBundlePrice = Math.max(0, Number(bundlePrice) || 0);
  const items = bundleDetails?.items ?? [];

  const permanentlyOwnedCharIds = new Set<number>();
  const permanentlyOwnedProductIds = new Set<number>();
  for (const owned of ownedCharacters) {
    if (owned.sourceType === "COMMISSION") continue;
    if (owned.unlockedBySubscription) continue;
    if (owned.characterId != null) permanentlyOwnedCharIds.add(owned.characterId);
    if (owned.storeProductId != null) permanentlyOwnedProductIds.add(owned.storeProductId);
  }

  const isItemPermanentlyOwned = (item: BundleItemDetail): boolean => {
    if (item.itemType !== "CHARACTER") return false;
    return (
      (item.characterId != null && permanentlyOwnedCharIds.has(item.characterId)) ||
      (item.productId != null && permanentlyOwnedProductIds.has(item.productId))
    );
  };

  let hasLed = false;
  let totalCharacterCount = 0;
  let ownedCharacterCount = 0;
  let allItemsHaveRetailPrice = items.length > 0;
  let totalRetail = 0;
  let remainingRetail = 0;
  let totalUnits = 0;
  let remainingUnits = 0;

  for (const item of items) {
    const qty = Math.max(1, Number(item.quantity) || 1);
    if (item.itemType === "LED") {
      hasLed = true;
    } else if (item.itemType === "CHARACTER") {
      totalCharacterCount += 1;
    }

    const owned = isItemPermanentlyOwned(item);
    if (owned) {
      ownedCharacterCount += 1;
    }

    totalUnits += qty;
    if (!owned) {
      remainingUnits += qty;
    }

    const unitPrice = Number(item.unitPrice ?? 0);
    if (unitPrice <= 0) {
      allItemsHaveRetailPrice = false;
    } else {
      const lineRetail = unitPrice * qty;
      totalRetail += lineRetail;
      if (!owned) {
        remainingRetail += lineRetail;
      }
    }
  }

  const originalPrice =
    Number(bundleDetails?.originalPrice ?? 0) > 0
      ? Number(bundleDetails?.originalPrice)
      : totalRetail;

  const isFullyOwned = !hasLed && totalCharacterCount > 0 && ownedCharacterCount >= totalCharacterCount;

  let effectivePrice = safeBundlePrice;
  if (isFullyOwned || remainingUnits <= 0) {
    effectivePrice = 0;
  } else if (ownedCharacterCount > 0) {
    if (allItemsHaveRetailPrice && totalRetail > 0) {
      effectivePrice = prorateHalfUp(safeBundlePrice, remainingRetail, totalRetail);
    } else if (totalUnits > 0) {
      effectivePrice = prorateHalfUp(safeBundlePrice, remainingUnits, totalUnits);
    }
  }

  const ownedDeduction = Math.max(0, safeBundlePrice - effectivePrice);
  const remainingOriginalPrice = allItemsHaveRetailPrice ? remainingRetail : originalPrice;
  const remainingSavings = Math.max(0, remainingOriginalPrice - effectivePrice);
  const bundleDiscountPercent =
    originalPrice > 0 && originalPrice > safeBundlePrice
      ? Math.round(((originalPrice - safeBundlePrice) / originalPrice) * 100)
      : 0;

  return {
    originalPrice,
    bundlePrice: safeBundlePrice,
    effectivePrice,
    ownedDeduction,
    remainingSavings,
    remainingOriginalPrice,
    bundleDiscountPercent,
    hasLed,
    totalCharacterCount,
    ownedCharacterCount,
    isFullyOwned,
    isItemPermanentlyOwned,
  };
}
