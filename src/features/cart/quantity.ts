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

/**
 * Returns the available hardware stock for a product or cart item:
 * - number >= 0 for LED hardware and bundles containing LED hardware
 * - null for digital-only items (CHARACTER, SUBSCRIPTION, digital-only BUNDLE) or when unknown
 */
export function stockQuantityOf(
  product: Pick<ProductDefinition, "productType" | "stockQuantity" | "ledDetails" | "bundleDetails"> & {
    availableStock?: number | null;
  },
): number | null {
  if (typeof product.availableStock === "number" && Number.isFinite(product.availableStock)) {
    return Math.max(0, Math.floor(product.availableStock));
  }
  if (product.availableStock === null) {
    return null;
  }
  if (typeof product.stockQuantity === "number" && Number.isFinite(product.stockQuantity)) {
    return Math.max(0, Math.floor(product.stockQuantity));
  }
  if (product.stockQuantity === null) {
    return null;
  }
  if (product.productType === "LED_MODEL" && typeof product.ledDetails?.stockQuantity === "number") {
    return Math.max(0, Math.floor(product.ledDetails.stockQuantity));
  }
  if (product.productType === "BUNDLE" && product.bundleDetails?.items?.length) {
    const ledItems = product.bundleDetails.items.filter(
      (b) => String(b.itemType ?? "").toUpperCase() === "LED",
    );
    if (ledItems.length === 0) return null;
    const requiredByModel = new Map<string, { required: number; stock: number }>();
    let hasKnownStock = false;
    for (const b of ledItems) {
      if (typeof b.stockQuantity !== "number") continue;
      hasKnownStock = true;
      const key = String(b.modelId ?? b.productId ?? b.modelName ?? "led");
      const qty = Math.max(1, Math.floor(b.quantity ?? 1));
      const existing = requiredByModel.get(key);
      if (existing) {
        existing.required += qty;
      } else {
        requiredByModel.set(key, { required: qty, stock: Math.max(0, Math.floor(b.stockQuantity)) });
      }
    }
    if (!hasKnownStock) return null;
    let minBundles = Infinity;
    for (const { required, stock } of requiredByModel.values()) {
      minBundles = Math.min(minBundles, Math.floor(stock / required));
    }
    return Number.isFinite(minBundles) ? Math.max(0, minBundles) : 0;
  }
  return null;
}

export function isOutOfStock(
  product: Pick<ProductDefinition, "productType" | "stockQuantity" | "ledDetails" | "bundleDetails"> & {
    availableStock?: number | null;
  },
): boolean {
  const stock = stockQuantityOf(product);
  return stock !== null && stock <= 0;
}

/** True when a cart item was adjusted to 0 by the system or has 0 hardware stock remaining. */
export function isCartItemOutOfStock(item: CartItem): boolean {
  if (item.quantity <= 0) return true;
  if (typeof item.availableStock === "number" && item.availableStock <= 0) return true;
  return false;
}

/** Effective max purchasable quantity for a cart line combining digital single-unit cap and hardware stock. */
export function effectiveCartMaxQuantity(item: CartItem, legacySingleUnit = false): number | null {
  const typeMax = legacySingleUnit ? 1 : maxQuantityOf(item);
  const stock = stockQuantityOf(item);
  if (typeMax !== null && stock !== null) return Math.min(typeMax, stock);
  if (typeMax !== null) return typeMax;
  return stock;
}
