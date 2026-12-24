import type {
  BundleDetail,
  CharacterDetail,
  LedDetail,
  SubscriptionDetail,
  TagItem,
} from "@/api_client";

export type ProductType = "LED_MODEL" | "CHARACTER" | "BUNDLE" | "SUBSCRIPTION";

export interface ProductDefinition {
  id: string;
  productId?: number;
  productType: ProductType;
  name: string;
  price: number;
  quantity?: number;
  description?: string;
  previewUrl?: string;
  galleryUrls?: string[];
  /** Link YouTube review của sản phẩm LED; không có thì ẩn khung video. */
  reviewVideoUrl?: string | null;
  tags?: TagItem[];
  soldCount?: number;
  /** Current purchasable hardware stock for LED and LED-containing bundles; null/undefined for digital products. */
  stockQuantity?: number | null;
  format?: string;
  animationType?: string;
  components?: ProductDefinition[];
  ledDetails?: LedDetail;
  characterDetails?: CharacterDetail;
  bundleDetails?: BundleDetail;
  subscriptionDetails?: SubscriptionDetail;
}

export interface CartStockAdjustment {
  cartItemId: number;
  productId: number;
  productName: string;
  previousQuantity: number;
  newQuantity: number;
  availableStock: number;
  reason: "REDUCED" | "OUT_OF_STOCK";
}

export interface CartItem extends ProductDefinition {
  cartItemId?: number;
  orderItemId?: number;
  quantity: number;
  isAvailable?: boolean;
  unavailableReason?: string | null;
  /** From the BE cart: 1 for digital items and bundles with a character, null when only stock limits it; undefined on an old BE. */
  maxQuantity?: number | null;
  /** From the BE cart: the line ships hardware (LED or a bundle with LED); undefined on an old BE. */
  requiresShipping?: boolean;
  /** From the BE cart: real-time available hardware stock (number >= 0) for LED / LED-bundles; null for digital. */
  availableStock?: number | null;
}
