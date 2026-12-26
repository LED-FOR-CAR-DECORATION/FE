import type { CartItemResponse, CartResponse } from "@/api_client";
import { ShoppingCartService } from "@/api_client";
import type { CartItem, CartStockAdjustment } from "@/features/cart/types";
import { mapBackendProductType } from "./products";
import "./client";

/** Fields added by the BE after the generated client; absent when the BE is older. */
type CartItemResponseWithLimits = CartItemResponse & {
  maxQuantity?: number | null;
  requiresShipping?: boolean;
  availableStock?: number | null;
};

type CartResponseWithAdjustments = CartResponse & {
  stockAdjustments?: CartStockAdjustment[];
};

export interface CartViewResult {
  items: CartItem[];
  stockAdjustments: CartStockAdjustment[];
}

export function mapCartItemResponseToCartItem(item: CartItemResponseWithLimits): CartItem {
  const availableStock =
    typeof item.availableStock === "number"
      ? item.availableStock
      : item.availableStock === null
        ? null
        : undefined;

  return {
    id: String(item.productId),
    productId: item.productId,
    cartItemId: item.cartItemId,
    productType: mapBackendProductType(item.productType),
    name: item.productName,
    price: Number(item.unitPrice ?? 0),
    quantity: item.quantity,
    previewUrl: item.thumbnailUrl || undefined,
    isAvailable: item.isAvailable,
    unavailableReason: item.unavailableReason,
    // `maxQuantity` is omitted (NON_NULL) when unlimited, so its absence means "no limit" only when the BE sends requiresShipping.
    maxQuantity: "requiresShipping" in item ? (item.maxQuantity ?? null) : undefined,
    requiresShipping: item.requiresShipping,
    availableStock,
    ...(availableStock !== undefined ? { stockQuantity: availableStock } : {}),
  };
}

export function mapCartResponseToItems(cart?: CartResponse): CartItem[] {
  if (!cart?.items) return [];
  return cart.items.map(mapCartItemResponseToCartItem);
}

export function mapCartResponseWithAdjustments(cart?: CartResponseWithAdjustments): CartViewResult {
  return {
    items: mapCartResponseToItems(cart),
    stockAdjustments: Array.isArray(cart?.stockAdjustments) ? cart.stockAdjustments : [],
  };
}

export async function apiViewCartWithAdjustments(): Promise<CartViewResult> {
  const res = await ShoppingCartService.viewCart();
  return mapCartResponseWithAdjustments(res.data as CartResponseWithAdjustments | undefined);
}

export async function apiViewCart(): Promise<CartItem[]> {
  const result = await apiViewCartWithAdjustments();
  return result.items;
}

export async function apiAddCartItem(productId: number, quantity: number = 1): Promise<CartItem[]> {
  const res = await ShoppingCartService.addItem({ productId, quantity });
  return mapCartResponseToItems(res.data);
}

export async function apiUpdateCartItemQuantity(cartItemId: number, quantity: number): Promise<CartItem[]> {
  const res = await ShoppingCartService.updateItemQuantity(cartItemId, { quantity });
  return mapCartResponseToItems(res.data);
}

export async function apiRemoveCartItem(cartItemId: number): Promise<CartItem[]> {
  const res = await ShoppingCartService.removeItem(cartItemId);
  return mapCartResponseToItems(res.data);
}

export async function apiClearCart(): Promise<void> {
  await ShoppingCartService.clearCart();
}

