"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useCart } from "@/features/cart/context/CartContext";
import { useGallery } from "@/features/character/context/GalleryContext";
import { fetchCartRecommendations, type RecommendedCatalogProduct } from "@/lib/api/products";
import { getApiErrorMessage } from "@/lib/api/auth";
import { queryKeys } from "@/lib/query/keys";
import { ProductCard, StoreCartToast, isProductOwned } from "./ProductCard";
import { AddToCartModal } from "./AddToCartModal";
import { ROUTES } from "@/config/routes";

const PAGE_SIZE = 4;

interface CartRecommendationsSectionProps {
  cartProductIds: string[];
}

export function CartRecommendationsSection({ cartProductIds }: CartRecommendationsSectionProps) {
  const { user, isAuthenticated } = useAuth();
  const { items: cartItems, addItem } = useCart();
  const { ownedCharacters, activeSubscription } = useGallery();
  const [page, setPage] = useState(0);
  const [toastNotice, setToastNotice] = useState<{ title: string; desc: string } | null>(null);
  const [modalProduct, setModalProduct] = useState<RecommendedCatalogProduct | null>(null);

  const sortedCartIds = useMemo(
    () => Array.from(new Set(cartProductIds.filter(Boolean))).sort(),
    [cartProductIds],
  );
  const cartIdsKey = sortedCartIds.join(",");
  const userKey = user?.userId ? String(user.userId) : "";
  const isLoggedInCustomer = isAuthenticated && Boolean(userKey) && user?.role === "CUSTOMER";

  const { data: recommendations = [], isLoading } = useQuery<RecommendedCatalogProduct[]>({
    queryKey: queryKeys.store.cartRecommendations(userKey, cartIdsKey, 8),
    queryFn: () => fetchCartRecommendations(sortedCartIds, 8),
    enabled: isLoggedInCustomer,
    staleTime: 60_000,
  });

  const totalPages = Math.max(1, Math.ceil(recommendations.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);

  useEffect(() => {
    setPage(0);
  }, [cartIdsKey, userKey]);

  const visibleItems = recommendations.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE,
  );

  const showCartToast = (title: string, desc: string) => {
    setToastNotice({ title, desc });
    window.setTimeout(() => setToastNotice(null), 3500);
  };

  const handleAdd = async (product: RecommendedCatalogProduct) => {
    if (product.productType === "LED_MODEL" || product.productType === "BUNDLE") {
      setModalProduct(product);
      return;
    }
    try {
      await addItem(product);
      showCartToast("Đã thêm vào giỏ hàng", product.name);
    } catch (err) {
      showCartToast("Không thể thêm", getApiErrorMessage(err, "Vui lòng thử lại."));
    }
  };

  if (!isLoggedInCustomer || (!isLoading && recommendations.length === 0)) {
    return null;
  }

  return (
    <section
      aria-labelledby="cart-recommendations-heading"
      className="mt-12 border-t-2 border-black pt-10"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 border border-black bg-primary px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[2px_2px_0_0_#000]">
            <Sparkles size={12} aria-hidden="true" />
            Cá nhân hóa cho bạn
          </span>
          <h2
            id="cart-recommendations-heading"
            className="mt-2 text-2xl font-black uppercase tracking-tight text-black"
          >
            Đề xuất dành riêng cho giỏ hàng của bạn
          </h2>
          <p className="mt-1 text-xs font-semibold text-text-muted">
            Chọn lọc dựa trên giỏ hàng, lịch sử mua và các thiết bị / nhân vật bạn đã sở hữu.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {totalPages > 1 && (
            <>
              <span className="mr-1 font-mono text-xs font-black text-text-muted tabular-nums">
                {safePage + 1}/{totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((prev) => (prev - 1 + totalPages) % totalPages)}
                aria-label="Xem 4 đề xuất trước"
                className="btn-secondary grid size-9 cursor-pointer place-items-center p-0! shadow-[2px_2px_0_0_#000]"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={() => setPage((prev) => (prev + 1) % totalPages)}
                aria-label="Xem 4 đề xuất tiếp theo"
                className="btn-secondary grid size-9 cursor-pointer place-items-center p-0! shadow-[2px_2px_0_0_#000]"
              >
                <ChevronRight size={16} />
              </button>
            </>
          )}
          <Link
            href={ROUTES.products}
            className="btn-secondary inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase shadow-[2px_2px_0_0_#000]"
          >
            <span>Cửa hàng</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="neo-box-no-hover h-72 animate-pulse bg-gray-100 p-4"
              aria-label="Đang tải sản phẩm đề xuất"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {visibleItems.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={(p) => void handleAdd(p as RecommendedCatalogProduct)}
              canBuy={isAuthenticated}
              isOwned={isProductOwned(product, ownedCharacters, activeSubscription)}
              isAlreadyInCart={cartItems.some((item) => item.id === String(product.id))}
              cartMaxQuantity={cartItems.find((item) => item.id === String(product.id))?.maxQuantity}
              highlightBadge={
                product.soldCount && product.soldCount > 0
                  ? `Đã bán ${product.soldCount}`
                  : undefined
              }
              recommendationReason={product.reason}
            />
          ))}
        </div>
      )}

      <AddToCartModal
        product={modalProduct}
        onClose={() => setModalProduct(null)}
        onAdded={(added, qty) => showCartToast("Đã thêm vào giỏ hàng", `${added.name} (×${qty})`)}
      />
      <StoreCartToast notice={toastNotice} />
    </section>
  );
}
