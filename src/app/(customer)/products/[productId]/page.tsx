"use client";

import { useQueryClient } from "@tanstack/react-query";
import { fetchStoreCatalogCached, fetchStoreProductDetailCached } from "@/lib/query/store";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  Monitor,
  PackageCheck,
  ShoppingCart,
} from "lucide-react";
import Header from "@/components/layout/Header";
import { useCart } from "@/features/cart/context/CartContext";
import { useGallery } from "@/features/character/context/GalleryContext";
import { useAuth } from "@/features/auth/hooks/useAuth";
import type { CatalogProduct } from "@/features/cart/catalog";
import { AddToCartModal } from "@/features/storefront/components/AddToCartModal";
import { StoreCartToast } from "@/features/storefront/components/ProductCard";
import { BundleContentsSection } from "@/features/storefront/components/BundleContentsSection";
import LedReviewVideo from "@/features/storefront/components/LedReviewVideo";
import ProductReviewsSection, { ProductRatingLink } from "@/features/storefront/components/ProductReviewsSection";
import { bundlePeriodText, describedTags, productDetailTexts } from "@/features/storefront/productDetails";
import { computeBundlePricing } from "@/features/storefront/bundlePricing";
import { getApiErrorMessage } from "@/lib/api/auth";
import { formatPrice, formatProductPrice } from "@/lib/currency";
import { isOutOfStock, isSingleUnit, stockQuantityOf } from "@/features/cart/quantity";
import { ROUTES, productPath, loginPath } from "@/config/routes";
import { formatPlanDuration } from "@/lib/subscriptionDuration";
import { storeImageUrl } from "@/lib/characterImage";
import { youtubeVideoId } from "@/lib/youtube";

/** Vietnamese labels for the LED spec keys the backend stores (seeders and the create-product form). */
const LED_SPEC_LABELS: Record<string, string> = {
  voltage: "Nguồn điện",
  pixelPitch: "Khoảng cách điểm ảnh",
  resolution: "Độ phân giải",
  connectivity: "Kết nối",
  dimensionsMm: "Kích thước (mm)",
  brightnessNits: "Độ sáng (nits)",
  widthPx: "Chiều rộng (px)",
  heightPx: "Chiều cao (px)",
  note: "Thông số khác",
};

/** Fallback for unknown keys: "refreshRateHz" -> "Refresh rate hz", so raw camelCase never shows. */
function humanizeSpecKey(key: string): string {
  const words = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").trim().toLowerCase();
  return words ? words[0].toUpperCase() + words.slice(1) : key;
}

function ledSpecRows(specs: Record<string, unknown>): [string, string][] {
  const rows: [string, string][] = [];
  const seen = new Set<string>();
  const add = (label: string, value: unknown) => {
    const text = Array.isArray(value) ? value.join(", ") : String(value ?? "").trim();
    if (!text || seen.has(label)) return;
    seen.add(label);
    rows.push([label, text]);
  };
  const hasResolution = typeof specs.resolution === "string" && specs.resolution.trim() !== "";
  for (const [key, value] of Object.entries(specs)) {
    if (key === "attributes") continue;
    if (hasResolution && (key === "widthPx" || key === "heightPx")) continue;
    add(LED_SPEC_LABELS[key] ?? humanizeSpecKey(key), value);
  }
  // Free-form rows from the create form are already labelled in Vietnamese; skip ones shown above.
  if (Array.isArray(specs.attributes)) {
    for (const attr of specs.attributes) {
      if (attr && typeof attr === "object" && "label" in attr && "value" in attr) {
        add(String(attr.label), attr.value);
      }
    }
  }
  return rows;
}

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams<{ productId: string }>();
  const { items: cartItems, addItem } = useCart();
  const {
    ownedCharacters,
    activeSubscriptions,
  } = useGallery();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const canBuy = isAuthenticated && !authLoading;

  const queryClient = useQueryClient();
  const [item, setItem] = useState<CatalogProduct | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);
  const [actionError, setActionError] = useState("");
  const [activeMedia, setActiveMedia] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [toastNotice, setToastNotice] = useState<{ title: string; desc: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    // Tải chi tiết tươi từ BE để luôn có số lượng tồn kho chính xác.
    Promise.all([
      fetchStoreProductDetailCached(queryClient, params.productId, { force: true }),
      fetchStoreCatalogCached(queryClient).catch(() => []),
    ])
      .then(([detail, catalog]) => {
        if (cancelled) return;
        setItem(detail);
        if (detail) {
          setRelatedProducts(
            catalog
              .filter((p) => p.id !== detail.id && p.productType === detail.productType)
              .slice(0, 4),
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [params.productId, queryClient]);

  if (loading) {
    return (
      <>
        <Header />
        <main className="flex-1 grid place-items-center p-20 bg-background">
          <p className="text-xs font-black uppercase tracking-wider text-text-muted">
            Đang tải chi tiết sản phẩm...
          </p>
        </main>
      </>
    );
  }

  if (!item) {
    return (
      <>
        <Header />
        <main className="flex-1 grid place-items-center p-20 bg-background">
          <div className="neo-box-no-hover bg-white p-12 text-center">
            <h1 className="text-2xl font-black uppercase">Không tìm thấy sản phẩm</h1>
            <p className="mt-2 text-xs font-semibold text-text-muted">
              Sản phẩm bạn đang tìm kiếm có thể đã được gỡ hoặc không tồn tại.
            </p>
            <Link href={ROUTES.products} className="btn-primary mt-5 inline-block text-xs font-black uppercase">
              Quay lại cửa hàng
            </Link>
          </div>
        </main>
      </>
    );
  }

  const isCharacter = item.productType === "CHARACTER";
  const isSubscription = item.productType === "SUBSCRIPTION";
  const isBundle = item.productType === "BUNDLE";
  // Bought once: characters, plans and bundles that include a character (no quantity picker, no second add).
  const isDigital = isSingleUnit(item);
  const isOwnedCharacter =
    isCharacter &&
    ownedCharacters.some(
      (owned) =>
        String(owned.storeProductId) === String(item.id) ||
        (item.characterDetails?.characterId != null &&
          owned.characterId === item.characterDetails.characterId)
    );
  const bundlePricing = isBundle
    ? computeBundlePricing(item.bundleDetails, item.price, ownedCharacters)
    : null;
  const isOwnedBundle = Boolean(bundlePricing?.isFullyOwned);
  const subDetail = item.subscriptionDetails;
  const subMobileProfiles = Number(subDetail?.maxMobileProfiles ?? 3);
  const subDiyDesigns = Number(subDetail?.maxDiyDesigns ?? 3);
  const subCommissionRevisions = Number(subDetail?.maxCommissionRevisions ?? 0);
  const isCurrentActiveSubscription =
    isSubscription &&
    activeSubscriptions.some(
      (active) =>
        active.productId === Number(item.id) ||
        (subDetail?.planCode != null && active.planCode === subDetail.planCode),
    );
  const isOwned =
    isOwnedCharacter ||
    isOwnedBundle ||
    isCurrentActiveSubscription;
  const bundleOwnedDeduction =
    !isOwned && isBundle && bundlePricing ? bundlePricing.ownedDeduction : 0;
  const effectiveItemPrice =
    isBundle && bundlePricing && !isOwned
      ? bundlePricing.effectivePrice
      : item.price;
  const isAlreadyInCart = cartItems.some((i) => i.id === String(item.id));
  const stockQty = stockQuantityOf(item);
  const outOfStock = isOutOfStock(item);
  const usesQuantityModal = item.productType === "LED_MODEL" || item.productType === "BUNDLE";

  const productTypeLabel = isSubscription
    ? "Gói thành viên"
    : item.productType === "BUNDLE"
      ? "Bundle"
      : isCharacter
        ? "Nhân vật Pixel"
        : "Thiết bị LED";

  const mediaList: string[] = Array.from(
    new Set(
      [item.previewUrl, ...(item.galleryUrls ?? [])].filter((url): url is string =>
        Boolean(url && url.trim()),
      ),
    ),
  );
  if (mediaList.length === 0) mediaList.push("");

  const currentPreview = mediaList[activeMedia] || item.previewUrl;

  const reviewVideoId = youtubeVideoId(item.reviewVideoUrl);

  const specifications: [string, string][] = [];
  if (item.ledDetails) {
    specifications.push(["Mã thiết bị", item.ledDetails.modelName]);
    specifications.push(["Tồn kho khả dụng", `${item.ledDetails.stockQuantity} sản phẩm`]);
    specifications.push(...ledSpecRows(item.ledDetails.specifications ?? {}));
  } else if (item.characterDetails) {
    specifications.push(["Phiên bản hiện tại", `v${item.characterDetails.versionNumber}`]);
    specifications.push(["Số khung hình", `${item.characterDetails.frameCount ?? 1} frames`]);
    specifications.push(["Độ trễ khung hình", `${item.characterDetails.frameDelayMs ?? 0} ms`]);
    specifications.push(["Định dạng tệp", "Ảnh động GIF (.gif)"]);
  } else if (item.bundleDetails) {
    if (stockQty !== null) {
      specifications.push(["Tồn kho khả dụng", `${stockQty} gói`]);
    }
    const period = bundlePeriodText(item.bundleDetails);
    if (period) specifications.push(["Thời gian ưu đãi", period]);
    specifications.push([
      "Thành phần gói",
      item.bundleDetails.items
        .map((bi) => `${bi.modelName ?? bi.characterName ?? "Sản phẩm"} (×${bi.quantity})`)
        .join(", "),
    ]);
  } else if (item.subscriptionDetails) {
    specifications.push(["Mã gói", item.subscriptionDetails.planCode]);
    specifications.push([
      "Thời hạn",
      item.subscriptionDetails.isLifetime
        ? "Trọn đời"
        : formatPlanDuration(item.subscriptionDetails as { durationSeconds?: number | null; durationDays?: number | null }, "30 ngày"),
    ]);
    const perks: string[] = [];
    if (subMobileProfiles > 3) perks.push(`Tối đa ${subMobileProfiles} mẫu chữ trên ứng dụng điện thoại`);
    if (subDiyDesigns > 3) perks.push(`Tối đa ${subDiyDesigns} bản DIY tự vẽ trên ứng dụng điện thoại`);
    if (subCommissionRevisions > 0)
      perks.push(`Cộng thêm +${subCommissionRevisions} lượt chỉnh sửa miễn phí / mỗi đơn thiết kế riêng`);
    if (perks.length > 0) {
      specifications.push(["Quyền lợi", perks.join(" · ")]);
    }
  }

  const detailTexts = productDetailTexts(item);
  const tagNotes = describedTags(item);

  const showCartToast = (title: string, desc: string) => {
    setToastNotice({ title, desc });
    window.setTimeout(() => setToastNotice(null), 3500);
  };

  const add = async (): Promise<boolean> => {
    if (!isAuthenticated) {
      router.push(loginPath(productPath(params.productId)));
      return false;
    }
    if (isOwned || outOfStock) return false;
    if (usesQuantityModal) {
      setActionError("");
      setIsAddModalOpen(true);
      return true;
    }
    setActionError("");
    setIsSubmitting(true);
    try {
      await addItem({ ...item, price: effectiveItemPrice }, 1);
      setAdded(true);
      showCartToast("Đã thêm vào giỏ hàng", item.name);
      return true;
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Không thể thêm sản phẩm vào giỏ hàng."));
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Header />
      <main className="flex-1 bg-background py-8 text-text-main">
        <div className="container mx-auto max-w-7xl px-4 lg:px-8">

          {/* Breadcrumb */}
          <nav className="mb-6 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-muted">
            <Link href="/" className="cursor-pointer hover:text-primary-ink hover:underline">
              Trang chủ
            </Link>
            <span>›</span>
            <Link href={ROUTES.products} className="cursor-pointer hover:text-primary-ink hover:underline">
              Cửa hàng
            </Link>
            <span>›</span>
            <Link
              href={`${ROUTES.products}?type=${item.productType}`}
              className="cursor-pointer hover:text-primary-ink hover:underline"
            >
              {productTypeLabel}
            </Link>
            <span>›</span>
            <span className="truncate font-black text-black">{item.name}</span>
          </nav>

          {/* Main Product Layout */}
          <div className="grid gap-6 lg:grid-cols-2">

            {/* ── Left Column: Media Gallery ── */}
            <div className="flex gap-3">
              {mediaList.length > 1 && (
                <div className="flex w-16 shrink-0 flex-col gap-2">
                  {mediaList.map((image, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setActiveMedia(index)}
                      className={`cursor-pointer relative aspect-square border-2 transition-all ${activeMedia === index
                        ? "border-black bg-primary/20 shadow-[2px_2px_0_0_#000]"
                        : "border-black bg-white hover:bg-gray-100"
                        }`}
                      aria-label={`Xem ảnh ${index + 1}`}
                    >
                      {image ? (
                        <Image src={storeImageUrl(image)} alt="" fill sizes="64px" className="object-contain p-1" />
                      ) : (
                        <Monitor size={16} className="m-auto text-primary-ink" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              <div
                className={`neo-box-no-hover relative flex min-h-[360px] flex-1 items-center justify-center overflow-hidden bg-white p-6 ${outOfStock ? "opacity-60 grayscale-[35%]" : ""
                  }`}
              >
                {currentPreview ? (
                  <Image
                    src={storeImageUrl(currentPreview)}
                    alt={`Ảnh sản phẩm ${item.name}`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 45vw"
                    priority
                    className="object-contain p-6 [image-rendering:pixelated]"
                  />
                ) : (
                  <div className="grid place-items-center text-xs font-black uppercase text-text-muted">
                    <Monitor size={48} className="mb-2 text-primary-ink/60" />
                    Hình ảnh sản phẩm
                  </div>
                )}
                {outOfStock && (
                  <span className="absolute right-3 top-3 border-2 border-black bg-red-600 px-3 py-1 text-xs font-black uppercase tracking-wider text-white shadow-[2px_2px_0_0_#000]">
                    Hết hàng
                  </span>
                )}
              </div>
            </div>

            {/* ── Center Column: Info & Actions ── */}
            <div className="flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="border border-black bg-white px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0_0_#000]">
                    {productTypeLabel}
                  </span>
                  {item.tags?.map((t) => (
                    <span
                      key={t.tagId}
                      className="border border-black bg-primary/20 px-2 py-0.5 text-[10px] font-black uppercase text-black"
                    >
                      #{t.name}
                    </span>
                  ))}
                </div>

                <h1 className="mt-3 text-2xl font-black uppercase leading-tight tracking-tight text-black sm:text-3xl">
                  {item.name}
                </h1>
                <ProductRatingLink productId={Number(item.id)} />

                <p className="mt-1 text-xs font-bold uppercase text-text-muted">
                  Sản phẩm chính hãng Lumintra Ecosystem
                </p>

                <div className="mt-4 border-b-2 border-dashed border-gray-300 pb-4">
                  <span className="block text-xs font-bold uppercase text-text-muted">
                    {bundleOwnedDeduction > 0
                      ? "Giá hoàn tất Bundle dành riêng cho bạn"
                      : isBundle && Number(item.bundleDetails?.originalPrice ?? 0) > effectiveItemPrice
                        ? "Giá ưu đãi Bundle"
                        : "Giá niêm yết"}
                  </span>
                  {bundleOwnedDeduction > 0 && bundlePricing && (
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-text-muted line-through tabular-nums">
                        {formatPrice(item.price)}
                      </span>
                      <span className="border border-black bg-emerald-200 px-2 py-0.5 text-[11px] font-black text-black tabular-nums">
                        Đã trừ {bundlePricing.ownedCharacterCount}/{bundlePricing.totalCharacterCount} nhân vật sở hữu (-{formatPrice(bundleOwnedDeduction)})
                        {bundlePricing.bundleDiscountPercent > 0
                          ? ` · Giữ ưu đãi -${bundlePricing.bundleDiscountPercent}%`
                          : ""}
                      </span>
                    </div>
                  )}
                  {isBundle &&
                    bundleOwnedDeduction === 0 &&
                    Number(item.bundleDetails?.originalPrice ?? 0) > effectiveItemPrice && (
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-text-muted line-through">
                          {formatPrice(Number(item.bundleDetails?.originalPrice ?? 0))}
                        </span>
                        <span className="border border-black bg-[#fef08a] px-2 py-0.5 text-[11px] font-black text-black">
                          Tiết kiệm{" "}
                          {formatPrice(
                            Number(item.bundleDetails?.originalPrice ?? 0) - effectiveItemPrice,
                          )}
                        </span>
                      </div>
                    )}
                  <strong className="text-3xl font-black text-primary-ink">
                    {formatProductPrice(effectiveItemPrice)}
                  </strong>
                </div>

                <p className="mt-4 text-sm font-medium leading-relaxed text-text-muted">
                  {isSubscription
                    ? [
                      subMobileProfiles > 3
                        ? `Tối đa ${subMobileProfiles} mẫu chữ trên ứng dụng điện thoại`
                        : null,
                      subDiyDesigns > 3
                        ? `Tối đa ${subDiyDesigns} bản DIY tự vẽ trên ứng dụng điện thoại`
                        : null,
                      subCommissionRevisions > 0
                        ? `Cộng thêm +${subCommissionRevisions} lượt chỉnh sửa miễn phí cho mỗi đơn thiết kế riêng`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || item.description || "Chưa có mô tả chi tiết cho sản phẩm này."
                    : item.description || "Chưa có mô tả chi tiết cho sản phẩm này."}
                </p>

                {/* Live Stock Status (physical / bundle products) */}
                {stockQty !== null && (
                  <div className="mt-5">
                    {outOfStock ? (
                      <div className="inline-flex items-center gap-2 border-2 border-red-600 bg-red-50 px-3 py-1.5 text-xs font-black uppercase text-red-700">
                        <AlertCircle size={15} aria-hidden />
                        <span>Hết hàng · Chờ nhập thêm hàng</span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-2 border-2 border-black bg-primary/20 px-3 py-1.5 text-xs font-black uppercase text-black shadow-[2px_2px_0_0_#000]">
                        <PackageCheck size={15} className="text-primary-ink" aria-hidden />
                        <span>Còn tồn kho: {stockQty.toLocaleString("vi-VN")} sản phẩm</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Purchase Buttons */}
              <div className="mt-6 border-t-2 border-black pt-5">
                {isOwned ? (
                  <div className="neo-box-no-hover border-amber-600 bg-amber-50 p-4 text-center">
                    <p className="font-black uppercase text-amber-900">
                      Bạn đã sở hữu sản phẩm này!
                    </p>
                    <Link
                      href={ROUTES.profile.gallery}
                      className="btn-primary mt-3 inline-block w-full py-2.5 text-center text-xs font-black uppercase"
                    >
                      Mở Thư viện nhân vật
                    </Link>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={add}
                    disabled={isSubmitting || outOfStock || (isDigital && isAlreadyInCart)}
                    className="btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-xs font-black uppercase shadow-[2px_2px_0_0_#000] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <ShoppingCart size={18} className="shrink-0" aria-hidden />
                    <span>
                      {outOfStock
                        ? "Hết hàng"
                        : isDigital && isAlreadyInCart
                          ? "Đã có trong giỏ hàng"
                          : added || isAlreadyInCart
                            ? "Đã thêm · Thêm tiếp"
                            : "Thêm vào giỏ hàng"}
                    </span>
                  </button>
                )}

                {actionError && (
                  <p role="alert" className="mt-3 border-2 border-red-600 bg-red-50 p-2.5 text-xs font-bold text-red-700">
                    {actionError}
                  </p>
                )}

                {!authLoading && !isAuthenticated && (
                  <p className="mt-3 text-center text-xs font-bold text-text-muted">
                    Vui lòng{" "}
                    <Link
                      href={loginPath(productPath(params.productId))}
                      className="cursor-pointer text-primary-ink underline font-black"
                    >
                      đăng nhập
                    </Link>{" "}
                    để thêm vào giỏ hàng.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* ── Bundle Contents Showcase (for BUNDLE products) ── */}
          {isBundle && item.bundleDetails && item.bundleDetails.items.length > 0 && (
            <BundleContentsSection
              bundleDetails={item.bundleDetails}
              bundlePrice={item.price}
              ownedCharacters={ownedCharacters}
            />
          )}

          {/* ── Specifications Section ── */}
          <section className="neo-box-no-hover mt-8 bg-white p-6">
            <h2 className="mb-4 flex items-center gap-2 border-b-2 border-black pb-3 text-sm font-black uppercase tracking-wider text-black">
              Thông số kỹ thuật &amp; Chi tiết
            </h2>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="min-w-0 space-y-5">
                {detailTexts.length === 0 && (
                  <p className="text-sm font-medium text-text-muted">Chưa có mô tả chi tiết cho sản phẩm này.</p>
                )}
                {detailTexts.map(({ title, text }) => (
                  <div key={title}>
                    <h3 className="mb-2 text-xs font-black uppercase text-black">{title}</h3>
                    <p className="whitespace-pre-line break-words text-sm font-medium leading-relaxed text-text-muted">{text}</p>
                  </div>
                ))}
                {tagNotes.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-black uppercase text-black">Phân loại</h3>
                    <dl className="space-y-1.5 text-sm">
                      {tagNotes.map((tag) => (
                        <div key={tag.name}>
                          <dt className="inline font-black text-black">{tag.name}: </dt>
                          <dd className="inline font-medium text-text-muted">{tag.description}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </div>
              <div>
                <p className="text-xs font-black uppercase text-black mb-2">Thông số chi tiết</p>
                <dl className="divide-y-2 divide-dashed divide-gray-200 border-2 border-black text-xs">
                  {specifications.map(([label, value]) => (
                    <div key={label} className="grid grid-cols-2 gap-3 p-2.5">
                      <dt className="font-bold text-text-muted uppercase">{label}</dt>
                      <dd className="font-black text-black text-right">{value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>

          <ProductReviewsSection productId={Number(item.id)} />

          {item.productType === "LED_MODEL" && reviewVideoId && (
            <LedReviewVideo key={reviewVideoId} videoId={reviewVideoId} />
          )}

          {/* ── Related Products ── */}
          {relatedProducts.length > 0 && (
            <section className="mt-10">
              <div className="mb-4 flex items-center justify-between border-b-2 border-black pb-3">
                <h2 className="text-base font-black uppercase tracking-wider text-black">
                  Sản phẩm tương tự
                </h2>
                <Link href={`${ROUTES.products}?type=${item.productType}`} className="cursor-pointer text-xs font-black uppercase text-primary-ink hover:underline">
                  Xem tất cả ›
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {relatedProducts.map((p) => {
                  const relatedOutOfStock = isOutOfStock(p);
                  return (
                    <Link
                      key={p.id}
                      href={productPath(p.id)}
                      prefetch={false}
                      className={`cursor-pointer neo-box group flex flex-col justify-between overflow-hidden bg-white p-3 transition-transform hover:-translate-y-0.5 ${relatedOutOfStock ? "opacity-60 grayscale-[35%]" : ""
                        }`}
                    >
                      <div className="relative aspect-square border-2 border-black bg-gray-50 flex items-center justify-center overflow-hidden">
                        {p.previewUrl ? (
                          <Image
                            src={storeImageUrl(p.previewUrl)}
                            alt={p.name}
                            fill
                            sizes="(max-width: 640px) 50vw, 25vw"
                            className="object-contain p-2 [image-rendering:pixelated]"
                          />
                        ) : (
                          <Monitor size={32} className="text-primary-ink/60" />
                        )}
                        {relatedOutOfStock && (
                          <span className="absolute right-1.5 top-1.5 border border-black bg-red-600 px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                            Hết hàng
                          </span>
                        )}
                      </div>
                      <div className="mt-2.5">
                        <p className="truncate text-xs font-black uppercase text-black group-hover:text-primary-ink">
                          {p.name}
                        </p>
                        <p className="mt-1 text-xs font-black text-primary-ink">
                          {formatProductPrice(p.price)}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

        </div>
        <AddToCartModal
          product={isAddModalOpen ? item : null}
          effectivePrice={effectiveItemPrice}
          onClose={() => setIsAddModalOpen(false)}
          onAdded={(addedProduct, qty) => {
            setAdded(true);
            showCartToast("Đã thêm vào giỏ hàng", `${addedProduct.name} (×${qty})`);
          }}
        />
        <StoreCartToast notice={toastNotice} />
      </main>
    </>
  );
}
