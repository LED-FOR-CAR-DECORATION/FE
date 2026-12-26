"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useQueries } from "@tanstack/react-query";
import Header from "@/components/layout/Header";
import { AlertTriangle, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart } from "@/features/cart/context/CartContext";
import NeoDialog from "@/components/ui/NeoDialog";
import UndoToast from "@/components/ui/UndoToast";
import { useUndoableDelete } from "@/lib/hooks/useUndoableDelete";
import {
  bundleIncludesCharacter,
  effectiveCartMaxQuantity,
  isCartItemOutOfStock,
  maxQuantityOf,
  stockQuantityOf,
} from "@/features/cart/quantity";
import { STORE_STALE_MS } from "@/lib/query/store";
import { queryKeys } from "@/lib/query/keys";
import { fetchStoreProductDetail } from "@/lib/api/products";
import { getApiErrorMessage } from "@/lib/api/auth";
import { CartRecommendationsSection } from "@/features/storefront/components/CartRecommendationsSection";

import { formatPrice, formatProductPrice } from "@/lib/currency";
import { ROUTES } from "@/config/routes";
import { storeImageUrl } from "@/lib/characterImage";

export default function CartPage() {
  const router = useRouter();
  const {
    items,
    isLoading,
    updateQuantity,
    adjustQuantity,
    refreshCart,
    mutationError,
    clearMutationError,
    stockAdjustments,
    clearStockAdjustments,
    removeItem,
    clearItems,
    selectedIds,
    selectedItems,
    selectedSubtotal,
    isSelected,
    toggleSelect,
    toggleSelectAll,
  } = useCart();
  const [error, setError] = useState("");
  const [deleteModal, setDeleteModal] = useState<
    | { mode: "selected" | "all" }
    | { mode: "single"; itemId: string; itemName: string }
    | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [stockErrors, setStockErrors] = useState<Record<string, string>>({});
  const [editingQty, setEditingQty] = useState<Record<string, string>>({});
  const pendingWasSelected = useRef(false);
  const itemUndo = useUndoableDelete({ onCommit: removeItem });

  // Re-check cart against real-time BE inventory every time the customer opens /cart.
  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const visibleItems = items.filter((item) => !itemUndo.isPending(item.id));
  const activeItems = visibleItems.filter((item) => !isCartItemOutOfStock(item));
  const outOfStockItems = visibleItems.filter((item) => isCartItemOutOfStock(item));

  // Only for an older BE whose cart has no `maxQuantity`: read each bundle once (cached) to know if it has a character.
  const legacyBundles = visibleItems.filter((item) => item.productType === "BUNDLE" && item.maxQuantity === undefined);
  const legacyBundleDetails = useQueries({
    queries: legacyBundles.map((item) => ({
      queryKey: queryKeys.store.productDetail(item.productId ?? item.id),
      queryFn: () => fetchStoreProductDetail(item.productId ?? item.id),
      staleTime: STORE_STALE_MS,
    })),
  });
  const legacyBundleHasCharacter = new Map(
    legacyBundles.map((item, index) => {
      const detail = legacyBundleDetails[index]?.data;
      return [item.id, detail ? bundleIncludesCharacter(detail) : false] as const;
    }),
  );
  const lineTypeMax = (item: (typeof items)[number]) =>
    legacyBundleHasCharacter.get(item.id) ? 1 : maxQuantityOf(item);
  const lineEffectiveMax = (item: (typeof items)[number]) =>
    effectiveCartMaxQuantity(item, legacyBundleHasCharacter.get(item.id) ?? false);

  const selectedQuantity = selectedItems.reduce((sum, item) => sum + item.quantity, 0);
  // Shipping fee is decided by the backend when the order is created (currently 0); no client-side estimate.
  const shipping = 0;
  const allSelected = activeItems.length > 0 && activeItems.every((item) => selectedIds.includes(item.id));
  const someSelected = selectedIds.length > 0 && !allSelected;

  const setItemStockError = (id: string, message: string) => {
    setStockErrors((prev) => ({ ...prev, [id]: message }));
  };

  const clearItemStockError = (id: string) => {
    setStockErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const scheduleRemove = (id: string, name: string) => {
    pendingWasSelected.current = isSelected(id);
    if (pendingWasSelected.current) toggleSelect(id);
    setError("");
    clearItemStockError(id);
    setEditingQty((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    itemUndo.schedule(id, name);
  };

  const undoRemove = () => {
    const pendingId = itemUndo.pending?.id;
    itemUndo.undo();
    if (pendingId && pendingWasSelected.current && !isSelected(pendingId)) toggleSelect(pendingId);
  };

  const requestSingleRemove = (item: (typeof items)[number]) => {
    setError("");
    clearItemStockError(item.id);
    setEditingQty((prev) => {
      if (!(item.id in prev)) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    setDeleteModal({ mode: "single", itemId: item.id, itemName: item.name });
  };

  const handleDecrementItem = (item: (typeof items)[number]) => {
    clearItemStockError(item.id);
    setEditingQty((prev) => {
      if (!(item.id in prev)) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
    // Customer decrements down to 0 -> show confirmation modal instead of deleting silently.
    if (item.quantity <= 1) {
      requestSingleRemove(item);
      return;
    }
    void adjustQuantity(item.id, -1).catch((err) => {
      setItemStockError(item.id, getApiErrorMessage(err, "Không thể cập nhật số lượng."));
    });
  };

  const handleIncrementItem = (item: (typeof items)[number]) => {
    const effectiveMax = lineEffectiveMax(item);
    const stock = stockQuantityOf(item);
    setEditingQty((prev) => {
      if (!(item.id in prev)) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    if (effectiveMax !== null && item.quantity + 1 > effectiveMax) {
      setItemStockError(
        item.id,
        stock !== null
          ? `Vượt quá số lượng tồn kho (chỉ còn ${stock} sản phẩm)`
          : "Vượt quá số lượng tối đa cho phép",
      );
      return;
    }

    clearItemStockError(item.id);
    void adjustQuantity(item.id, 1).catch((err) => {
      setItemStockError(item.id, getApiErrorMessage(err, "Vượt quá số lượng tồn kho."));
    });
  };

  const handleManualQuantityChange = (item: (typeof items)[number], raw: string) => {
    const digitsOnly = raw.replace(/[^0-9]/g, "");
    setEditingQty((prev) => ({ ...prev, [item.id]: digitsOnly }));
    if (digitsOnly === "") {
      clearItemStockError(item.id);
      return;
    }
    const parsed = Number.parseInt(digitsOnly, 10);
    if (!Number.isFinite(parsed)) return;

    if (parsed === 0) {
      requestSingleRemove(item);
      return;
    }

    const effectiveMax = lineEffectiveMax(item);
    const stock = stockQuantityOf(item);
    if (effectiveMax !== null && parsed > effectiveMax) {
      setItemStockError(
        item.id,
        stock !== null
          ? `Vượt quá số lượng tồn kho (chỉ còn ${stock} sản phẩm)`
          : "Vượt quá số lượng tối đa cho phép",
      );
      const clamped = Math.max(1, effectiveMax);
      setEditingQty((prev) => ({ ...prev, [item.id]: String(clamped) }));
      if (clamped !== item.quantity) {
        void updateQuantity(item.id, clamped).catch((err) => {
          setItemStockError(item.id, getApiErrorMessage(err, "Vượt quá số lượng tồn kho."));
        });
      }
      return;
    }

    clearItemStockError(item.id);
    if (parsed !== item.quantity) {
      void updateQuantity(item.id, parsed).catch((err) => {
        setItemStockError(item.id, getApiErrorMessage(err, "Vượt quá số lượng tồn kho."));
      });
    }
  };

  const handleManualQuantityBlur = (item: (typeof items)[number]) => {
    setEditingQty((prev) => {
      if (!(item.id in prev)) return prev;
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
  };

  const confirmDelete = async () => {
    if (!deleteModal) return;
    setIsDeleting(true);
    try {
      if (deleteModal.mode === "single") {
        clearItemStockError(deleteModal.itemId);
        await removeItem(deleteModal.itemId);
      } else {
        await clearItems(deleteModal.mode === "selected" ? selectedIds : undefined);
      }
      setDeleteModal(null);
    } finally {
      setIsDeleting(false);
    }
  };
  const deleteCount =
    deleteModal?.mode === "single"
      ? 1
      : deleteModal?.mode === "selected"
        ? selectedIds.length
        : visibleItems.length;

  const goToCheckout = () => {
    if (!selectedItems.length) {
      setError("Vui lòng chọn ít nhất 1 sản phẩm để thanh toán.");
      return;
    }
    // An item waiting in the undo window must not travel to checkout.
    if (itemUndo.pending && isSelected(itemUndo.pending.id)) toggleSelect(itemUndo.pending.id);
    router.push(ROUTES.checkout);
  };

  const hasAdjustments = stockAdjustments.length > 0;
  const allAdjustmentsOutOfStock =
    hasAdjustments && stockAdjustments.every((adj) => adj.reason === "OUT_OF_STOCK");
  const allAdjustmentsReduced =
    hasAdjustments && stockAdjustments.every((adj) => adj.reason === "REDUCED");
  const adjustmentDialogTitle = allAdjustmentsOutOfStock
    ? "Sản phẩm trong giỏ hàng đã hết hàng"
    : allAdjustmentsReduced
      ? "Thông báo cập nhật tồn kho"
      : "Cập nhật giỏ hàng theo tồn kho";

  if (isLoading) return <><Header /><main className="flex-1 grid place-items-center p-20">Đang tải giỏ hàng...</main></>;

  return (
    <>
      <Header />
      <main className="flex-1 bg-background py-10">
        <div className="container mx-auto min-h-[60vh] max-w-5xl px-4">
          <div className="mb-8 flex items-center gap-3"><ShoppingBag size={28} /><h1 className="text-3xl font-black uppercase">Giỏ hàng</h1></div>
          {visibleItems.length === 0 ? (
            <div className="neo-box-no-hover bg-white p-14 text-center">
              <ShoppingBag className="mx-auto mb-4 text-primary-dark" size={42} />
              <h2 className="mb-2 text-xl font-black">Giỏ hàng đang trống</h2>
              <Link href={ROUTES.products} className="btn-primary inline-block mt-4">Tiếp tục mua sắm</Link>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="neo-box-no-hover h-fit bg-white lg:col-span-2">
                {/* Thanh chọn tất cả (chỉ tính sản phẩm còn hàng) */}
                {activeItems.length > 0 && (
                  <label className="flex cursor-pointer items-center gap-3 border-b-2 border-black bg-gray-50 px-4 py-3 text-sm font-bold">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(element) => { if (element) element.indeterminate = someSelected; }}
                      onChange={() => { toggleSelectAll(); setError(""); }}
                      className="h-4 w-4 cursor-pointer accent-primary-ink"
                      aria-label="Chọn tất cả sản phẩm"
                    />
                    <span>Chọn tất cả ({activeItems.length} sản phẩm)</span>
                  </label>
                )}

                {activeItems.map((item) => {
                  const checked = isSelected(item.id);
                  const typeMax = lineTypeMax(item);
                  const effectiveMax = lineEffectiveMax(item);
                  const stock = stockQuantityOf(item);
                  const fixedQuantity = typeMax === 1;
                  const overDigitalLimit = typeMax !== null && item.quantity > typeMax;
                  const itemStockError = stockErrors[item.id];
                  const atMaxStock = effectiveMax !== null && item.quantity >= effectiveMax;
                  const displayedInputValue = item.id in editingQty ? editingQty[item.id] : String(item.quantity);

                  return (
                    <div key={item.id} className={`flex flex-wrap items-center gap-4 border-b-2 border-gray-100 p-4 last:border-0 transition-colors ${checked ? "bg-primary/10" : ""}`}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => { toggleSelect(item.id); setError(""); }}
                        className="h-4 w-4 cursor-pointer accent-primary-ink"
                        aria-label={`Chọn ${item.name} để thanh toán`}
                      />
                      <div className="relative h-20 w-20 overflow-hidden border-2 border-black bg-gray-100">
                        {item.previewUrl ? (
                          <Image src={storeImageUrl(item.previewUrl)} alt={item.name} fill sizes="80px" className="object-contain p-1" />
                        ) : (
                          <span className="grid h-full place-items-center text-xs font-bold">[IMG]</span>
                        )}
                      </div>
                      <div className="min-w-40 flex-1">
                        <h2 className="font-black">{item.name}</h2>
                        <p className="text-sm text-text-muted">
                          {item.price === 0 ? "Miễn phí" : `${formatPrice(item.price)} / sản phẩm`}
                        </p>
                        {stock !== null && (
                          <p className="mt-0.5 text-xs font-bold text-primary-ink tabular-nums">
                            Còn tồn kho: {stock.toLocaleString("vi-VN")}
                          </p>
                        )}
                      </div>
                      {!fixedQuantity && (
                        <div className="flex h-9 shrink-0 border-2 border-black bg-white">
                          <button
                            type="button"
                            onClick={() => handleDecrementItem(item)}
                            className="cursor-pointer w-9 border-r-2 border-black hover:bg-gray-100"
                            aria-label={item.quantity <= 1 ? `Bỏ ${item.name} khỏi giỏ hàng` : "Giảm số lượng"}
                          >
                            <Minus size={14} className="mx-auto" />
                          </button>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={displayedInputValue}
                            onChange={(e) => handleManualQuantityChange(item, e.target.value)}
                            onBlur={() => handleManualQuantityBlur(item)}
                            aria-label={`Số lượng của ${item.name}`}
                            className="w-11 bg-white text-center font-bold outline-none tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => handleIncrementItem(item)}
                            className={`cursor-pointer w-9 border-l-2 border-black hover:bg-gray-100 ${atMaxStock ? "bg-gray-50 text-text-muted" : ""
                              }`}
                            aria-label="Tăng số lượng"
                          >
                            <Plus size={14} className="mx-auto" />
                          </button>
                        </div>
                      )}
                      {fixedQuantity && !overDigitalLimit && (
                        <span className="text-xs font-bold text-text-muted" title="Sản phẩm có nhân vật chỉ mua được 1 lần">SL: 1</span>
                      )}
                      <strong className="min-w-28 shrink-0 text-right whitespace-nowrap text-primary-ink">
                        {formatProductPrice(item.price * item.quantity)}
                      </strong>
                      {itemStockError && (
                        <p role="alert" className="w-full text-xs font-bold text-red-600">
                          {itemStockError}
                        </p>
                      )}
                      {overDigitalLimit && (
                        <div role="alert" className="flex w-full flex-wrap items-center justify-between gap-2 border-2 border-amber-600 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                          <span>Gói có nhân vật chỉ mua được {typeMax} lần, giỏ đang có {item.quantity}.</span>
                          <button type="button" className="btn-secondary px-2! py-1! text-xs" onClick={() => void updateQuantity(item.id, typeMax ?? 1).catch(() => undefined)}>
                            Đặt lại về {typeMax}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Mục Hết hàng (do hệ thống tự điều chỉnh quantity = 0 vì hết tồn kho) — hiển thị mờ ở dưới cùng */}
                {outOfStockItems.length > 0 && (
                  <div className={activeItems.length > 0 ? "border-t-2 border-black bg-gray-50/70" : "bg-gray-50/70"}>
                    <div className="flex items-center justify-between border-b-2 border-dashed border-gray-300 px-4 py-2.5">
                      <span className="text-xs font-black uppercase tracking-wider text-red-700">
                        Hết hàng ({outOfStockItems.length})
                      </span>
                      <span className="text-[11px] font-bold text-text-muted">
                        Chờ nhập thêm hàng
                      </span>
                    </div>
                    {outOfStockItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center gap-4 border-b border-gray-200 p-4 last:border-0 opacity-55 grayscale-[40%]"
                      >
                        <input
                          type="checkbox"
                          checked={false}
                          disabled
                          className="h-4 w-4 cursor-not-allowed opacity-40"
                          aria-label={`${item.name} hiện đã hết hàng`}
                        />
                        <div className="relative h-20 w-20 overflow-hidden border-2 border-black bg-gray-100">
                          {item.previewUrl ? (
                            <Image src={storeImageUrl(item.previewUrl)} alt={item.name} fill sizes="80px" className="object-contain p-1" />
                          ) : (
                            <span className="grid h-full place-items-center text-xs font-bold">[IMG]</span>
                          )}
                          <span className="absolute inset-x-0 bottom-0 bg-red-600/90 py-0.5 text-center text-[9px] font-black uppercase text-white">
                            Hết hàng
                          </span>
                        </div>
                        <div className="min-w-40 flex-1">
                          <h2 className="font-black text-black">{item.name}</h2>
                          <p className="text-sm text-text-muted">
                            {item.price === 0 ? "Miễn phí" : `${formatPrice(item.price)} / sản phẩm`}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2">
                            <span className="inline-block border border-red-600 bg-red-50 px-2 py-0.5 text-[11px] font-black uppercase text-red-700">
                              Chờ nhập thêm hàng
                            </span>
                            <button
                              type="button"
                              onClick={() => scheduleRemove(item.id, item.name)}
                              className="cursor-pointer text-[11px] font-bold text-red-600 hover:underline"
                            >
                              Bỏ khỏi giỏ
                            </button>
                          </div>
                        </div>
                        <span className="border-2 border-black/40 bg-gray-100 px-3 py-1.5 text-xs font-black text-text-muted tabular-nums">
                          SL: 0
                        </span>
                        <strong className="min-w-28 shrink-0 text-right whitespace-nowrap text-text-muted">
                          {formatProductPrice(0)}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-5 border-t-2 border-gray-100 px-4 py-3">
                  <button type="button" onClick={() => setDeleteModal({ mode: "selected" })} disabled={!selectedIds.length} className="cursor-pointer flex items-center gap-2 text-sm font-bold text-red-600 hover:underline disabled:cursor-not-allowed disabled:opacity-40"><Trash2 size={15} /> Xóa đã chọn ({selectedIds.length})</button>
                  <button type="button" onClick={() => setDeleteModal({ mode: "all" })} className="cursor-pointer flex items-center gap-2 text-sm font-bold text-red-600 hover:underline"><Trash2 size={15} /> Xóa toàn bộ</button>
                </div>
              </div>

              <div className="neo-box-no-hover h-fit bg-white p-5 lg:sticky lg:top-28">
                <h2 className="mb-4 border-b-2 border-black pb-3 text-lg font-black uppercase">Tóm tắt</h2>
                <div className="mb-2 flex justify-between text-sm font-bold"><span>Đã chọn</span><span>{selectedItems.length} sản phẩm ({selectedQuantity} món)</span></div>
                <div className="flex justify-between text-sm font-bold"><span>Tạm tính</span><span>{selectedItems.length ? formatProductPrice(selectedSubtotal) : formatPrice(0)}</span></div>
                <div className="mt-2 flex justify-between text-sm font-bold"><span>Vận chuyển</span><span>{shipping === 0 ? "Miễn phí" : formatPrice(shipping)}</span></div>
                <div className="mt-4 flex justify-between border-t-2 border-dashed border-black pt-3 text-xl font-black"><span>Tổng</span><span className="text-primary-ink">{selectedItems.length ? formatProductPrice(selectedSubtotal + shipping) : formatPrice(0)}</span></div>
                {error && <p role="alert" className="mt-3 border-2 border-red-600 bg-red-50 p-2 text-xs font-bold text-red-700">{error}</p>}
                <button
                  type="button"
                  onClick={goToCheckout}
                  disabled={!selectedItems.length}
                  className="btn-primary mt-5 block w-full py-3 text-center"
                >
                  Mua hàng ({selectedItems.length})
                </button>
                {!selectedItems.length && (
                  <p className="mt-2 text-center text-xs font-semibold text-text-muted">
                    {activeItems.length === 0 && outOfStockItems.length > 0
                      ? "Các sản phẩm trong giỏ hiện đã hết hàng"
                      : "Tick chọn sản phẩm để thanh toán"}
                  </p>
                )}
                {mutationError && (
                  <p role="alert" className="mt-3 flex items-start justify-between gap-2 border-2 border-red-600 bg-red-50 p-2 text-xs font-bold text-red-700">
                    <span>{mutationError}</span>
                    <button type="button" onClick={clearMutationError} className="cursor-pointer" aria-label="Đóng thông báo lỗi">×</button>
                  </p>
                )}
                {itemUndo.error && <p role="alert" className="mt-3 border-2 border-red-600 bg-red-50 p-2 text-xs font-bold text-red-700">{itemUndo.error}</p>}
              </div>
            </div>
          )}

          <CartRecommendationsSection
            cartProductIds={visibleItems.map((item) => String(item.productId ?? item.id))}
          />
        </div>
      </main>
      <UndoToast message={itemUndo.pending ? `Đã xóa “${itemUndo.pending.label}” khỏi giỏ` : null} onUndo={undoRemove} />
      {hasAdjustments && (
        <NeoDialog
          tone={allAdjustmentsOutOfStock ? "danger" : "default"}
          size="md"
          title={adjustmentDialogTitle}
          onClose={clearStockAdjustments}
          footer={
            <button type="button" className="btn-primary" onClick={clearStockAdjustments}>
              Đã hiểu
            </button>
          }
        >
          <div className="space-y-3">
            {stockAdjustments.map((adj) => {
              const isOos = adj.reason === "OUT_OF_STOCK";
              return (
                <div
                  key={`${adj.cartItemId}-${adj.productId}`}
                  className={`flex items-start gap-3 border-2 p-3 text-sm ${isOos
                    ? "border-red-600 bg-red-50 text-red-900"
                    : "border-black bg-amber-50 text-black"
                    }`}
                >
                  <AlertTriangle
                    size={18}
                    className={`mt-0.5 shrink-0 ${isOos ? "text-red-600" : "text-amber-700"}`}
                    aria-hidden
                  />
                  <div className="leading-relaxed">
                    {isOos ? (
                      <p className="font-bold">
                        Sản phẩm <span className="font-black uppercase">{adj.productName}</span> hiện đã{" "}
                        <span className="font-black text-red-700">hết hàng</span> (trước đó trong giỏ có{" "}
                        {adj.previousQuantity}). Sản phẩm đã được chuyển xuống mục{" "}
                        <span className="font-black">Hết hàng</span> để chờ nhập thêm hàng. Mong quý khách thông cảm.
                      </p>
                    ) : (
                      <p className="font-bold">
                        Số lượng tồn kho của <span className="font-black uppercase">{adj.productName}</span> chỉ còn lại{" "}
                        <span className="font-black text-primary-ink">{adj.availableStock}</span> (đã tự động điều chỉnh từ{" "}
                        {adj.previousQuantity} xuống {adj.newQuantity}). Mong quý khách thông cảm.
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </NeoDialog>
      )}
      {deleteModal && (
        <NeoDialog
          tone="danger"
          size="sm"
          title={deleteModal.mode === "all" ? "Xóa toàn bộ giỏ hàng?" : `Xóa ${deleteCount} sản phẩm đã chọn?`}
          description={
            deleteModal.mode === "single"
              ? `Sản phẩm “${deleteModal.itemName}” sẽ bị xóa khỏi giỏ hàng. Bạn có thể thêm lại từ trang sản phẩm.`
              : "Sản phẩm sẽ bị xóa khỏi giỏ hàng. Bạn có thể thêm lại từ trang sản phẩm."
          }
          onClose={() => setDeleteModal(null)}
          busy={isDeleting}
          footer={
            <>
              <button type="button" className="btn-secondary" onClick={() => setDeleteModal(null)} disabled={isDeleting}>
                Giữ lại
              </button>
              <button type="button" className="btn-danger" onClick={() => void confirmDelete()} disabled={isDeleting} aria-busy={isDeleting}>
                {isDeleting ? "Đang xóa..." : `Xóa ${deleteCount} sản phẩm`}
              </button>
            </>
          }
        />
      )}
    </>
  );
}
