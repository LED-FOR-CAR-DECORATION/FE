"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Minus, Monitor, PackageCheck, Plus, ShoppingCart } from "lucide-react";
import NeoDialog from "@/components/ui/NeoDialog";
import type { CatalogProduct } from "@/features/cart/catalog";
import { useCart } from "@/features/cart/context/CartContext";
import { useGallery } from "@/features/character/context/GalleryContext";
import { isSingleUnit, stockQuantityOf } from "@/features/cart/quantity";
import { computeBundlePricing } from "@/features/storefront/bundlePricing";
import { fetchStoreProductDetail } from "@/lib/api/products";
import { getApiErrorMessage } from "@/lib/api/auth";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice, formatProductPrice } from "@/lib/currency";
import { storeImageUrl } from "@/lib/characterImage";

interface AddToCartModalProps {
  product: CatalogProduct | null;
  onClose: () => void;
  onAdded?: (product: CatalogProduct, quantity: number) => void;
  /** Optional unit price override (e.g. Complete-Your-Bundle or subscription upgrade price). */
  effectivePrice?: number;
}

/**
 * Neo-Brutalist quantity selector modal shown when adding stocked products (LED / Bundle) to cart.
 * Fetches live stock from BE on open, supports manual numeric input + +/- buttons, and enforces stock limits.
 */
export function AddToCartModal({
  product,
  onClose,
  onAdded,
  effectivePrice,
}: AddToCartModalProps) {
  const queryClient = useQueryClient();
  const { items: cartItems, addItem } = useCart();
  const { ownedCharacters } = useGallery();

  const [detail, setDetail] = useState<CatalogProduct | null>(null);
  const [loadingStock, setLoadingStock] = useState(false);
  const [quantityInput, setQuantityInput] = useState("1");
  const [stockWarning, setStockWarning] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [imgError, setImgError] = useState(false);

  const productId = product?.productId ?? (product ? Number(product.id) : null);

  useEffect(() => {
    if (!product) return;
    setDetail(null);
    setQuantityInput("1");
    setStockWarning("");
    setSubmitError("");
    setImgError(false);

    if (!productId || !Number.isFinite(productId) || productId <= 0) return;

    let cancelled = false;
    setLoadingStock(true);
    fetchStoreProductDetail(productId)
      .then((fresh) => {
        if (cancelled || !fresh) return;
        setDetail(fresh);
        queryClient.setQueryData(queryKeys.store.productDetail(productId), fresh);
      })
      .catch(() => {
        // Fall back to list product snapshot if detail lookup fails.
      })
      .finally(() => {
        if (!cancelled) setLoadingStock(false);
      });

    return () => {
      cancelled = true;
    };
  }, [product, productId, queryClient]);

  if (!product) return null;

  const activeProduct = detail ?? product;
  const bundlePricing =
    activeProduct.productType === "BUNDLE" && activeProduct.bundleDetails
      ? computeBundlePricing(activeProduct.bundleDetails, activeProduct.price, ownedCharacters)
      : null;
  const isFullyOwnedBundle = Boolean(bundlePricing?.isFullyOwned);
  const bundleOwnedDeduction =
    bundlePricing && !isFullyOwnedBundle ? bundlePricing.ownedDeduction : 0;
  const unitPrice =
    effectivePrice !== undefined
      ? effectivePrice
      : bundlePricing && !isFullyOwnedBundle
        ? bundlePricing.effectivePrice
        : activeProduct.price;
  const existingCartLine = cartItems.find((entry) => entry.id === String(activeProduct.id));
  const inCartQty = existingCartLine ? Math.max(0, existingCartLine.quantity) : 0;
  const singleUnit = isSingleUnit({
    ...activeProduct,
    maxQuantity: existingCartLine?.maxQuantity,
  });

  const liveStock = stockQuantityOf(activeProduct);
  const outOfStock = liveStock !== null && liveStock <= 0;

  let maxAddable: number | null = null;
  if (isFullyOwnedBundle) {
    maxAddable = 0;
  } else if (singleUnit) {
    if (inCartQty >= 1) {
      maxAddable = 0;
    } else if (liveStock !== null) {
      maxAddable = Math.min(1, liveStock);
    } else {
      maxAddable = 1;
    }
  } else if (liveStock !== null) {
    maxAddable = Math.max(0, liveStock - inCartQty);
  }

  const parsedInput = Number.parseInt(quantityInput, 10);
  const validQty = Number.isFinite(parsedInput) && parsedInput >= 1 ? parsedInput : 0;

  const overStockMessage = (): string => {
    if (isFullyOwnedBundle) {
      return "Bạn đã sở hữu toàn bộ nhân vật trong Bundle này.";
    }
    if (singleUnit && inCartQty >= 1) {
      return "Gói có nhân vật này đã có trong giỏ hàng (tối đa 1 sản phẩm).";
    }
    if (singleUnit) {
      return "Sản phẩm này chỉ có thể mua tối đa 1 đơn vị.";
    }
    if (liveStock !== null && liveStock <= 0) {
      return "Sản phẩm hiện đã hết hàng.";
    }
    if (liveStock !== null && inCartQty > 0) {
      return `Đã vượt quá số lượng tồn kho (còn ${liveStock} sản phẩm, giỏ hàng đã có ${inCartQty}).`;
    }
    if (liveStock !== null) {
      return `Đã vượt quá số lượng tồn kho (chỉ còn ${liveStock} sản phẩm).`;
    }
    return "Đã vượt quá số lượng cho phép.";
  };

  const handleDecrement = () => {
    setSubmitError("");
    setStockWarning("");
    const current = validQty > 0 ? validQty : 1;
    const next = Math.max(1, current - 1);
    setQuantityInput(String(next));
  };

  const handleIncrement = () => {
    setSubmitError("");
    const current = validQty > 0 ? validQty : 0;
    const next = current + 1;
    if (maxAddable !== null && next > maxAddable) {
      setStockWarning(overStockMessage());
      if (maxAddable > 0 && current > maxAddable) {
        setQuantityInput(String(maxAddable));
      }
      return;
    }
    setStockWarning("");
    setQuantityInput(String(next));
  };

  const handleManualInputChange = (raw: string) => {
    setSubmitError("");
    // Allow clearing while typing or typing digits only
    const digitsOnly = raw.replace(/[^0-9]/g, "");
    if (digitsOnly === "") {
      setQuantityInput("");
      setStockWarning("");
      return;
    }
    const numeric = Number.parseInt(digitsOnly, 10);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setQuantityInput("1");
      setStockWarning("");
      return;
    }
    if (maxAddable !== null && numeric > maxAddable) {
      setStockWarning(overStockMessage());
      setQuantityInput(maxAddable > 0 ? String(maxAddable) : "0");
      return;
    }
    setStockWarning("");
    setQuantityInput(String(numeric));
  };

  const handleInputBlur = () => {
    if (quantityInput.trim() === "" || validQty < 1) {
      setQuantityInput(maxAddable === 0 ? "0" : "1");
    }
  };

  const isBlockedByLimit =
    outOfStock ||
    maxAddable === 0 ||
    validQty < 1 ||
    (maxAddable !== null && validQty > maxAddable);

  const handleConfirm = async () => {
    if (submitting) return;
    if (maxAddable !== null && validQty > maxAddable) {
      setStockWarning(overStockMessage());
      return;
    }
    if (isBlockedByLimit) return;

    setSubmitting(true);
    setSubmitError("");
    setStockWarning("");
    try {
      await addItem(
        {
          ...activeProduct,
          price: unitPrice,
          ...(liveStock !== null ? { stockQuantity: liveStock } : {}),
        },
        validQty,
      );
      onAdded?.(activeProduct, validQty);
      onClose();
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, "Số lượng yêu cầu vượt quá tồn kho hiện có."));
      // Re-fetch live stock so the modal displays the latest available count
      if (productId && Number.isFinite(productId) && productId > 0) {
        fetchStoreProductDetail(productId)
          .then((fresh) => {
            if (!fresh) return;
            setDetail(fresh);
            queryClient.setQueryData(queryKeys.store.productDetail(productId), fresh);
            const refreshedStock = stockQuantityOf(fresh);
            if (refreshedStock !== null) {
              const refreshedAddable = Math.max(0, refreshedStock - inCartQty);
              if (validQty > refreshedAddable) {
                setQuantityInput(refreshedAddable > 0 ? String(refreshedAddable) : "0");
              }
            }
          })
          .catch(() => undefined);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const displayQty = outOfStock || maxAddable === 0 ? 0 : validQty;

  return (
    <NeoDialog
      size="sm"
      title="Chọn số lượng"
      onClose={onClose}
      busy={submitting}
      footer={
        <>
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Hủy
          </button>
          <button
            type="button"
            className="btn-primary inline-flex items-center gap-2"
            onClick={() => void handleConfirm()}
            disabled={submitting || isBlockedByLimit}
            aria-busy={submitting}
          >
            <ShoppingCart size={15} aria-hidden />
            <span>
              {submitting
                ? "Đang thêm..."
                : isFullyOwnedBundle
                  ? "Đã sở hữu"
                  : outOfStock
                    ? "Hết hàng"
                    : "Thêm vào giỏ hàng"}
            </span>
          </button>
        </>
      }
    >
      <div className="flex flex-col items-center text-center">
        {/* Product Artwork */}
        <div
          className={`relative h-40 w-40 overflow-hidden border-2 border-black bg-gray-50 shadow-[3px_3px_0_0_#000] ${outOfStock ? "opacity-55 grayscale-[40%]" : ""
            }`}
        >
          {activeProduct.previewUrl && !imgError ? (
            <Image
              src={storeImageUrl(activeProduct.previewUrl)}
              alt={activeProduct.name}
              fill
              sizes="160px"
              className="object-contain p-2 [image-rendering:pixelated]"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="grid h-full w-full place-items-center">
              <Monitor size={46} strokeWidth={1.5} className="text-primary-ink/60" />
            </div>
          )}
          {outOfStock && (
            <span className="absolute inset-x-2 bottom-2 border border-black bg-red-600 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
              Hết hàng
            </span>
          )}
        </div>

        {/* Name & Unit Price */}
        <h3 className="mt-4 text-base font-black uppercase leading-snug text-black">
          {activeProduct.name}
        </h3>
        {bundleOwnedDeduction > 0 && bundlePricing && (
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
            <span className="text-xs font-bold text-text-muted line-through tabular-nums">
              {formatPrice(activeProduct.price)}
            </span>
            <span className="border border-black bg-emerald-200 px-2 py-0.5 text-[10px] font-black text-black tabular-nums">
              Đã trừ {bundlePricing.ownedCharacterCount}/{bundlePricing.totalCharacterCount} nhân vật sở hữu (-{formatPrice(bundleOwnedDeduction)})
            </span>
          </div>
        )}
        <p className="mt-1 text-lg font-black text-primary-ink">
          {isFullyOwnedBundle ? "Đã sở hữu toàn bộ" : formatProductPrice(unitPrice)}
        </p>

        {/* Live Stock Info */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold">
          {loadingStock && liveStock === null ? (
            <span className="border border-black bg-gray-100 px-2.5 py-1 text-text-muted">
              Đang kiểm tra tồn kho...
            </span>
          ) : outOfStock ? (
            <span className="inline-flex items-center gap-1 border-2 border-red-600 bg-red-50 px-2.5 py-1 font-black text-red-700">
              <AlertCircle size={13} aria-hidden />
              Hết hàng (Tồn kho: 0)
            </span>
          ) : liveStock !== null ? (
            <span className="inline-flex items-center gap-1 border border-black bg-primary/20 px-2.5 py-1 font-black text-black">
              <PackageCheck size={13} className="text-primary-ink" aria-hidden />
              Còn tồn kho: {liveStock.toLocaleString("vi-VN")} sản phẩm
            </span>
          ) : (
            <span className="border border-black bg-gray-100 px-2.5 py-1 text-black">
              Sản phẩm kỹ thuật số
            </span>
          )}
        </div>

        {inCartQty > 0 && liveStock !== null && !outOfStock && (
          <p className="mt-1.5 text-[11px] font-bold text-text-muted">
            Giỏ hàng hiện có {inCartQty} sản phẩm
            {maxAddable !== null
              ? maxAddable > 0
                ? ` · Có thể thêm tối đa ${maxAddable}`
                : " · Đã đạt mức tồn kho tối đa"
              : ""}
          </p>
        )}

        {/* Quantity Controls: - [input] + */}
        <div className="mt-5 w-full">
          <label
            htmlFor="add-to-cart-qty-input"
            className="mb-2 block text-[11px] font-black uppercase tracking-wider text-text-muted"
          >
            Số lượng muốn thêm
          </label>
          <div className="mx-auto flex h-11 w-fit items-center border-2 border-black bg-white shadow-[3px_3px_0_0_#000]">
            <button
              type="button"
              onClick={handleDecrement}
              disabled={submitting || outOfStock || maxAddable === 0 || validQty <= 1}
              className="flex h-full w-11 cursor-pointer items-center justify-center border-r-2 border-black font-black transition-colors hover:bg-gray-100 active:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Giảm số lượng"
            >
              <Minus size={15} />
            </button>
            <input
              id="add-to-cart-qty-input"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={outOfStock || maxAddable === 0 ? "0" : quantityInput}
              disabled={submitting || outOfStock || maxAddable === 0}
              onChange={(e) => handleManualInputChange(e.target.value)}
              onBlur={handleInputBlur}
              aria-label="Nhập số lượng sản phẩm"
              className="h-full w-20 bg-white text-center text-base font-black text-black outline-none tabular-nums disabled:bg-gray-100 disabled:text-text-muted"
            />
            <button
              type="button"
              onClick={handleIncrement}
              disabled={submitting || outOfStock || isFullyOwnedBundle}
              className={`flex h-full w-11 cursor-pointer items-center justify-center border-l-2 border-black font-black transition-colors hover:bg-gray-100 active:bg-gray-200 disabled:cursor-not-allowed disabled:opacity-40 ${maxAddable !== null && validQty >= maxAddable ? "bg-gray-50 text-text-muted" : ""
                }`}
              aria-label="Tăng số lượng"
            >
              <Plus size={15} />
            </button>
          </div>

          {/* Over-stock or API error message */}
          {(stockWarning || submitError) && (
            <p
              role="alert"
              className="mt-3 text-xs font-bold text-red-600"
            >
              {submitError || stockWarning}
            </p>
          )}

          {!stockWarning && !submitError && maxAddable === 0 && !outOfStock && (
            <p role="alert" className="mt-3 text-xs font-bold text-red-600">
              {overStockMessage()}
            </p>
          )}

          {displayQty > 0 && (
            <p className="mt-3 border-t-2 border-dashed border-gray-200 pt-2.5 text-xs font-bold text-text-muted">
              Tạm tính:{" "}
              <strong className="text-sm font-black text-primary-ink">
                {formatProductPrice(unitPrice * displayQty)}
              </strong>
            </p>
          )}
        </div>
      </div>
    </NeoDialog >
  );
}
