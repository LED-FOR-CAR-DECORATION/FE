import type { CartItem, ProductDefinition } from "@/features/cart/types";

/** A bundle that includes a character can only be bought once, like the character itself. */
export function bundleIncludesCharacter(product: Pick<ProductDefinition, "bundleDetails" | "components">): boolean {
  return Boolean(
    product.bundleDetails?.items?.some((item) => String(item.itemType ?? "").toUpperCase() === "CHARACTER") ||
      product.components?.some((component) => component.productType === "CHARACTER"),
  );
}

/**
 * Highest quantity allowed for a cart line or a product about to be added: 1 for characters, plans and bundles that
 * include a character; null when only stock limits it. Uses the BE's `maxQuantity` when the cart sent it.
 */
export function maxQuantityOf(
  item: Pick<CartItem, "productType" | "bundleDetails" | "components"> & { maxQuantity?: number | null },
): number | null {
  if (item.maxQuantity !== undefined) return item.maxQuantity;
  const type = String(item.productType ?? "").toUpperCase();
  if (type === "CHARACTER" || type === "SUBSCRIPTION") return 1;
  if (type === "BUNDLE" && bundleIncludesCharacter(item)) return 1;
  return null;
}

export function isSingleUnit(
  item: Pick<CartItem, "productType" | "bundleDetails" | "components"> & { maxQuantity?: number | null },
): boolean {
  return maxQuantityOf(item) === 1;
}
