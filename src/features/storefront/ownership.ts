import type { CatalogProduct } from "@/features/cart/catalog";
import type { CustomerActiveSubscription, CustomerGalleryItem } from "@/lib/api/customerCharacters";
import { computeBundlePricing } from "./bundlePricing";

/** Quyền sở hữu nhân vật và mọi gói còn hiệu lực do API trả về. */
export function isProductOwned(
  product: CatalogProduct,
  ownedCharacters: CustomerGalleryItem[],
  activeSubscriptions: readonly CustomerActiveSubscription[] = [],
): boolean {
  if (product.productType === "CHARACTER") {
    return ownedCharacters.some((owned) => String(owned.storeProductId) === String(product.id) ||
      (product.characterDetails?.characterId != null && owned.characterId === product.characterDetails.characterId));
  }
  if (product.productType === "SUBSCRIPTION") {
    return activeSubscriptions.some((subscription) => subscription.productId === Number(product.id) ||
      (product.subscriptionDetails?.planCode != null && subscription.planCode === product.subscriptionDetails.planCode));
  }
  if (product.productType === "BUNDLE") {
    return computeBundlePricing(product.bundleDetails, product.price, ownedCharacters).isFullyOwned;
  }
  return false;
}
