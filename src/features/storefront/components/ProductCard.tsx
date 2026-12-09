"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, CheckCircle, Monitor, ShoppingCart } from "lucide-react";
import type { CatalogProduct } from "@/features/cart/catalog";
import type {
  CustomerActiveSubscription,
  CustomerGalleryItem,
} from "@/lib/api/customerCharacters";
import { formatProductPrice } from "@/lib/currency";
import { isOutOfStock, isSingleUnit, stockQuantityOf } from "@/features/cart/quantity";
import { computeBundlePricing } from "@/features/storefront/bundlePricing";
import { ROUTES, productPath } from "@/config/routes";

/**
 * Checks whether a catalog product is already owned by the customer.
 * - CHARACTER: permanently owned.
 * - SUBSCRIPTION: customer already holds this active subscription plan.
 * - BUNDLE (Complete-Your-Bundle): owned ONLY when it has no physical LED and ALL
 *   characters in the bundle are permanently owned.
 */
export function isProductOwned(
  product: CatalogProduct,
  ownedCharacters: CustomerGalleryItem[],
  activeSubscription: CustomerActiveSubscription | null | undefined,
): boolean {
  if (product.productType === "CHARACTER") {
    return ownedCharacters.some(
      (owned) =>
        String(owned.storeProductId) === String(product.id) ||
        (product.characterDetails?.characterId != null &&
          owned.characterId === product.characterDetails.characterId),
    );
  }
  if (product.productType === "SUBSCRIPTION") {
    return (
      activeSubscription != null &&
      (activeSubscription.productId === Number(product.id) ||
        (product.subscriptionDetails?.planCode != null &&
          activeSubscription.planCode === product.subscriptionDetails.planCode))
    );
  }
  if (product.productType === "BUNDLE") {
    return computeBundlePricing(product.bundleDetails, product.price, ownedCharacters).isFullyOwned;
  }
  return false;
}

function ProductArtwork({ product }: { product: CatalogProduct }) {
  const [imgError, setImgError] = useState(false);

  if (product.previewUrl && !imgError) {
    return (
      <Image
        src={product.previewUrl}
        alt={product.name}
        fill
        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
        className="object-contain [image-rendering:pixelated]"
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <div className="grid h-full w-full place-items-center bg-gray-50">
      <Monitor size={54} strokeWidth={1.5} className="text-primary-ink/60" />
    </div>
  );
}

export interface ProductCardProps {
  product: CatalogProduct;
  onAdd: (product: CatalogProduct) => void;
  canBuy: boolean;
  isOwned?: boolean;
  isAlreadyInCart?: boolean;
  /** `maxQuantity` of this product's cart line, which knows the limit even when the list item does not. */
  cartMaxQuantity?: number | null;
  /** Compact viewport-fitted mode for 1-screen storefront grid (no fixed aspect-square). */
  compact?: boolean;
  /** Optional highlight ribbon (e.g. "TOP #1") displayed at top-right of the artwork. */
  highlightBadge?: string;
  /** Optional short Vietnamese explanation for why this product is recommended. */
  recommendationReason?: string;
  /** Total units sold for this product (falls back to product.soldCount if omitted). */
  soldCount?: number;
}

/**
 * Shared Neo-Brutalism product card used across the Store catalog (/products)
 * and Featured Products section on the Landing page (/).
 */
export function ProductCard({
  product,
  onAdd,
  canBuy,
  isOwned = false,
  isAlreadyInCart = false,
  cartMaxQuantity,
  compact = false,
  highlightBadge,
  recommendationReason,
  soldCount,
}: ProductCardProps) {
  const displaySoldCount =
    typeof soldCount === "number"
      ? soldCount
      : typeof product.soldCount === "number"
        ? product.soldCount
        : undefined;
  const isCharacter = product.productType === "CHARACTER";
  const isBundle = product.productType === "BUNDLE";
  const isSubscription = product.productType === "SUBSCRIPTION";
  const stockQty = stockQuantityOf(product);
  const outOfStock = isOutOfStock(product);
  // Characters, plans and bundles that include a character are bought once.
  const isDigitalSingle = isAlreadyInCart && (cartMaxQuantity === 1 || isSingleUnit(product));
  const isBlockedFromAdd = !canBuy || isOwned || isDigitalSingle || outOfStock;

  const buttonTitle = !canBuy
    ? "Vui lòng đăng nhập để thêm vào giỏ hàng"
    : outOfStock
      ? "Sản phẩm hiện đã hết hàng"
      : isOwned
        ? "Bạn đã sở hữu nhân vật này"
        : isDigitalSingle
          ? isBundle
            ? "Gói có nhân vật đã có trong giỏ hàng (chỉ mua 1)"
            : "Sản phẩm kỹ thuật số đã có trong giỏ hàng"
          : undefined;

  const typeLabel = isSubscription
    ? "Gói thành viên"
    : isBundle
      ? "Gói sản phẩm"
      : isCharacter
        ? "Nhân vật"
        : "Thiết bị LED";

  return (
    <article
      className={`neo-box group relative flex h-full min-h-0 flex-col justify-between overflow-hidden bg-white transition-all ${
        outOfStock ? "opacity-60 grayscale-[35%]" : ""
      }`}
    >
      <Link href={productPath(product.id)} prefetch={false} className="flex min-h-0 flex-1 cursor-pointer flex-col">
        {/* Image Area */}
        <div
          className={`relative overflow-hidden border-b-2 border-black bg-gray-50 ${
            compact ? "min-h-[112px] flex-1" : "aspect-square"
          }`}
        >
          <ProductArtwork product={product} />
          <span className="absolute left-2 top-2 border border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0_0_#000]">
            {typeLabel}
          </span>
          {(highlightBadge || isOwned || outOfStock) && (
            <div className="absolute right-2 top-2 flex flex-col items-end gap-1">
              {outOfStock && (
                <span className="border border-black bg-red-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-[1px_1px_0_0_#000]">
                  Hết hàng
                </span>
              )}
              {highlightBadge && (
                <span className="border border-black bg-[#fef08a] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0_0_#000]">
                  {highlightBadge}
                </span>
              )}
              {isOwned && (
                <span className="border border-black bg-emerald-300 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0_0_#000]">
                  Đã sở hữu
                </span>
              )}
            </div>
          )}
        </div>

        {/* Details */}
        <div
          className={
            compact
              ? "flex shrink-0 flex-col justify-between p-2.5"
              : "flex flex-1 flex-col justify-between p-3.5"
          }
        >
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
              {typeLabel}
            </p>
            <h3
              className={`font-black uppercase leading-snug text-black transition-colors group-hover:text-primary-ink ${
                compact
                  ? "mt-0.5 line-clamp-1 text-xs sm:text-sm"
                  : "mt-1 line-clamp-2 min-h-10 text-sm"
              }`}
            >
              {product.name}
            </h3>
            {recommendationReason && (
              <p className="mt-1.5 inline-block max-w-full truncate border border-black bg-[#eef8f0] px-1.5 py-0.5 text-[10px] font-bold text-primary-ink">
                {recommendationReason}
              </p>
            )}
            {product.tags && product.tags.length > 0 ? (
              <div
                className={
                  compact
                    ? "mt-1.5 flex h-5 min-w-0 flex-nowrap items-center gap-1 overflow-hidden"
                    : "mt-2 flex h-6 min-w-0 flex-nowrap items-center gap-1 overflow-hidden"
                }
              >
                {product.tags.slice(0, 2).map((tag, idx) => (
                  <span
                    key={tag.tagId ?? tag.name ?? idx}
                    title={`#${tag.name}`}
                    className="min-w-0 truncate border border-black bg-primary/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-black"
                  >
                    #{tag.name}
                  </span>
                ))}
                {product.tags.length > 2 && (
                  <span
                    title={product.tags
                      .slice(2)
                      .map((t) => `#${t.name}`)
                      .join(", ")}
                    aria-label={`Còn ${product.tags.length - 2} thẻ khác`}
                    className="shrink-0 border border-black bg-gray-100 px-1.5 py-0.5 text-[10px] font-black text-black"
                  >
                    ...
                  </span>
                )}
              </div>
            ) : !compact ? (
              <div className="mt-2 h-6" aria-hidden="true" />
            ) : null}
          </div>

          <div
            className={`flex items-end justify-between gap-2 border-t-2 border-dashed border-gray-200 ${
              compact ? "mt-2 pr-10 pt-2" : "mt-3 pr-12 pt-3"
            }`}
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                <span className="text-[10px] font-bold uppercase text-text-muted">Giá bán</span>
                {displaySoldCount !== undefined && (
                  <span className="text-[10px] font-bold text-text-muted tabular-nums">
                    · Đã bán {displaySoldCount.toLocaleString("vi-VN")}
                  </span>
                )}
                {stockQty !== null && (
                  <span
                    className={`text-[10px] font-black tabular-nums ${
                      outOfStock ? "text-red-600" : "text-primary-ink"
                    }`}
                  >
                    · {outOfStock ? "Hết hàng" : `Còn ${stockQty.toLocaleString("vi-VN")}`}
                  </span>
                )}
              </div>
              <strong className="block text-sm font-black text-primary-ink sm:text-base">
                {formatProductPrice(product.price)}
              </strong>
            </div>
          </div>
        </div>
      </Link>

      <button
        type="button"
        disabled={isBlockedFromAdd}
        title={buttonTitle}
        onClick={() => onAdd(product)}
        className={`absolute grid place-items-center p-0! shadow-[2px_2px_0_0_#000] ${
          compact ? "bottom-2.5 right-2.5 size-8" : "bottom-3.5 right-3.5 size-9"
        } ${
          outOfStock
            ? "cursor-not-allowed border-2 border-black bg-gray-200 text-gray-500"
            : isOwned || isDigitalSingle
              ? "cursor-not-allowed border-2 border-black bg-emerald-200 text-black"
              : "btn-primary"
        }`}
        aria-label={
          outOfStock
            ? `${product.name} đã hết hàng`
            : isOwned
              ? `${product.name} đã sở hữu`
              : isDigitalSingle
                ? `${product.name} đã có trong giỏ hàng`
                : `Thêm ${product.name} vào giỏ hàng`
        }
      >
        {isOwned || isDigitalSingle ? (
          <Check size={compact ? 16 : 18} className="shrink-0" aria-hidden />
        ) : (
          <ShoppingCart size={compact ? 16 : 18} className="shrink-0" aria-hidden />
        )}
      </button>
    </article>
  );
}

/**
 * Floating Neo-Brutalist cart toast notification shared between Landing and Store pages.
 */
export function StoreCartToast({ notice }: { notice: { title: string; desc: string } | null }) {
  if (!notice) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="neo-box-no-hover fixed bottom-6 right-6 z-50 flex items-center gap-3 border-2 border-black bg-white px-5 py-3.5 shadow-[4px_4px_0_0_#000]"
    >
      <CheckCircle size={20} className="shrink-0 text-primary-ink" />
      <div>
        <p className="text-xs font-black uppercase text-black">{notice.title}</p>
        <p className="text-xs font-bold text-text-muted">{notice.desc}</p>
      </div>
      <Link
        href={ROUTES.cart}
        className="btn-primary ml-2 px-3 py-1.5 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
      >
        Xem giỏ
      </Link>
    </div>
  );
}
