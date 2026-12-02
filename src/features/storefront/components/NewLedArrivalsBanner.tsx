"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Cpu, Monitor, ShoppingCart, Sparkles } from "lucide-react";
import type { RecommendedCatalogProduct } from "@/lib/api/products";
import { isOutOfStock, stockQuantityOf } from "@/features/cart/quantity";
import { formatProductPrice } from "@/lib/currency";
import { ROUTES, productPath } from "@/config/routes";

interface NewLedArrivalsBannerProps {
  items: RecommendedCatalogProduct[];
  loading: boolean;
  canBuy: boolean;
  onAdd?: (product: RecommendedCatalogProduct) => void;
}

const SLIDE_DURATION_MS = 6500;

function extractLedSpecChips(product: RecommendedCatalogProduct): string[] {
  const specs = product.ledDetails?.specifications;
  if (!specs || typeof specs !== "object") return [];
  const chips: string[] = [];
  const res = specs.resolution ?? specs.matrixSize;
  const pitch = specs.pixelPitch;
  const conn = specs.connectivity;
  const brightness = specs.brightnessNits;
  if (typeof res === "string" && res.trim()) chips.push(`Độ phân giải ${res}`);
  if (typeof pitch === "string" && pitch.trim()) chips.push(pitch);
  if (typeof conn === "string" && conn.trim()) chips.push(conn);
  if (typeof brightness === "number" && brightness > 0) chips.push(`${brightness} nits`);
  return chips.slice(0, 4);
}

/**
 * Neo-Brutalist 2-column showcase banner modeled after HeroShowcase,
 * dedicated to highlighting newly stocked / newly added LED hardware models.
 */
export function NewLedArrivalsBanner({
  items,
  loading,
  canBuy,
  onAdd,
}: NewLedArrivalsBannerProps) {
  const [current, setCurrent] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const safeIndex = items.length > 0 ? current % items.length : 0;

  useEffect(() => {
    if (items.length <= 1 || isHovered || loading) return;
    const timer = window.setInterval(() => {
      setCurrent((prev) => (prev + 1) % items.length);
    }, SLIDE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [items.length, isHovered, loading]);

  const prevSlide = useCallback(() => {
    if (items.length <= 1) return;
    setCurrent((prev) => (prev - 1 + items.length) % items.length);
  }, [items.length]);

  const nextSlide = useCallback(() => {
    if (items.length <= 1) return;
    setCurrent((prev) => (prev + 1) % items.length);
  }, [items.length]);

  if (!loading && items.length === 0) {
    return null;
  }

  const activeLed = items[safeIndex];
  const specChips = activeLed ? extractLedSpecChips(activeLed) : [];
  const stockQty = activeLed ? stockQuantityOf(activeLed) : null;
  const outOfStock = activeLed ? isOutOfStock(activeLed) : false;
  const imageSrc = activeLed?.previewUrl && !failedUrls[activeLed.previewUrl]
    ? activeLed.previewUrl
    : null;

  return (
    <section
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative overflow-hidden border-b-2 border-black bg-white text-text-main"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(137,200,155,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(137,200,155,0.2) 1px, transparent 1px)",
        backgroundSize: "32px 32px",
      }}
      aria-roledescription="carousel"
      aria-label="Mẫu LED mới nhập kho"
    >
      <div className="mx-auto w-full max-w-[1280px] px-4 py-12 lg:px-8 lg:py-16">
        {loading || !activeLed ? (
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div className="h-7 w-44 animate-pulse border-2 border-black/20 bg-gray-100" />
              <div className="h-14 w-3/4 animate-pulse border-2 border-black/20 bg-gray-100" />
              <div className="h-16 w-full max-w-lg animate-pulse border-2 border-black/20 bg-gray-100" />
            </div>
            <div className="flex justify-center lg:col-span-5 lg:justify-end">
              <div className="h-[360px] w-full max-w-[360px] animate-pulse border-2 border-black/20 bg-gray-100" />
            </div>
          </div>
        ) : (
          <>
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              {/* Left: Badge, Headline, Description, Specs & CTAs */}
              <div className="space-y-5 lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 border-2 border-black bg-primary px-3 py-1 text-xs font-black uppercase tracking-wider text-black shadow-[2px_2px_0_0_#000]">
                    <Sparkles size={13} aria-hidden="true" />
                    Mẫu LED mới nhập
                  </span>
                  {outOfStock ? (
                    <span className="inline-flex items-center gap-1 border-2 border-black bg-red-600 px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-white shadow-[2px_2px_0_0_#000]">
                      Hết hàng
                    </span>
                  ) : typeof stockQty === "number" && stockQty > 0 ? (
                    <span className="inline-flex items-center gap-1 border-2 border-black bg-[#fef08a] px-2.5 py-1 text-[11px] font-black uppercase tracking-wider text-black shadow-[2px_2px_0_0_#000]">
                      Sẵn kho: {stockQty} bộ
                    </span>
                  ) : null}
                </div>

                <h2 className="text-3xl font-black uppercase leading-[1.08] tracking-tight text-black sm:text-4xl lg:text-5xl">
                  {activeLed.name}
                </h2>

                <p className="max-w-lg text-sm font-medium leading-relaxed text-text-muted sm:text-base">
                  {activeLed.description ||
                    "Thiết bị LED ma trận thế hệ mới vừa nhập kho, hiển thị sắc nét cả ngày lẫn đêm và đồng bộ 1 chạm qua ứng dụng Lumintra."}
                </p>

                {specChips.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {specChips.map((chip) => (
                      <span
                        key={chip}
                        className="inline-flex items-center gap-1 border-2 border-black bg-white px-2.5 py-1 text-[11px] font-black uppercase text-black shadow-[2px_2px_0_0_#000]"
                      >
                        <Cpu size={12} className="text-primary-ink" aria-hidden="true" />
                        {chip}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href={productPath(activeLed.id)}
                    prefetch={false}
                    className="btn-primary inline-flex min-h-12 items-center gap-2 border-2 border-black px-6 py-3 text-xs font-black uppercase shadow-[4px_4px_0_0_#000]"
                  >
                    <span>Xem chi tiết mẫu LED</span>
                    <ArrowRight size={16} />
                  </Link>

                  {onAdd && canBuy ? (
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onAdd(activeLed)}
                      className="btn-secondary inline-flex min-h-12 items-center gap-2 border-2 border-black px-6 py-3 text-xs font-black uppercase shadow-[4px_4px_0_0_#000] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <ShoppingCart size={15} className="text-primary-ink" />
                      <span>{outOfStock ? "Hết hàng" : "Thêm vào giỏ hàng"}</span>
                    </button>
                  ) : (
                    <Link
                      href={`${ROUTES.products}?type=LED_MODEL`}
                      className="btn-secondary inline-flex min-h-12 items-center gap-2 border-2 border-black px-6 py-3 text-xs font-black uppercase shadow-[4px_4px_0_0_#000]"
                    >
                      <Monitor size={15} className="text-primary-ink" />
                      <span>Tất cả mẫu LED</span>
                    </Link>
                  )}
                </div>
              </div>

              {/* Right: Flagship Spotlight Card matching HeroShowcase */}
              <div className="flex justify-center lg:col-span-5 lg:justify-end">
                <div
                  className={`w-full max-w-[360px] border-2 border-black bg-white p-4 shadow-[8px_8px_0_0_#000] ${
                    outOfStock ? "opacity-60 grayscale-[35%]" : ""
                  }`}
                >
                  <div className="relative aspect-square w-full overflow-hidden border-2 border-black bg-gray-50">
                    {imageSrc ? (
                      <Image
                        src={imageSrc}
                        alt={activeLed.name}
                        fill
                        sizes="(max-width: 1024px) 320px, 360px"
                        className="object-contain p-4 [image-rendering:pixelated]"
                        onError={() =>
                          setFailedUrls((prev) => ({ ...prev, [imageSrc]: true }))
                        }
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center bg-gray-50">
                        <Monitor size={64} strokeWidth={1.5} className="text-primary-ink" aria-hidden="true" />
                      </div>
                    )}
                    <span className="absolute left-2.5 top-2.5 border border-black bg-[#fef08a] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-black shadow-[1px_1px_0_0_#000]">
                      Mới nhập
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3 pt-1">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black uppercase text-black">
                        {activeLed.name}
                      </p>
                      <p className="text-xs font-black tabular-nums text-primary-ink">
                        {formatProductPrice(activeLed.price)}
                      </p>
                    </div>
                    <Link
                      href={productPath(activeLed.id)}
                      prefetch={false}
                      className="btn-primary shrink-0 px-3 py-1.5 text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000]"
                    >
                      Xem ngay
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Slide Switcher matching HeroShowcase */}
            <div className="mt-10 flex items-center justify-between gap-4 border-t-2 border-black pt-5">
              <div className="flex items-center gap-2">
                {items.map((led, index) => {
                  const isActive = index === safeIndex;
                  return (
                    <button
                      key={led.id}
                      type="button"
                      onClick={() => setCurrent(index)}
                      aria-label={`Xem mẫu LED mới ${index + 1}: ${led.name}`}
                      aria-current={isActive ? "true" : undefined}
                      className={`h-2.5 cursor-pointer border-2 border-black transition-all ${
                        isActive ? "w-10 bg-primary" : "w-2.5 bg-white hover:bg-primary/40"
                      }`}
                    />
                  );
                })}
              </div>

              {items.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Mẫu LED trước"
                    className="btn-secondary grid size-9 cursor-pointer place-items-center p-0! shadow-[2px_2px_0_0_#000]"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Mẫu LED tiếp theo"
                    className="btn-secondary grid size-9 cursor-pointer place-items-center p-0! shadow-[2px_2px_0_0_#000]"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
