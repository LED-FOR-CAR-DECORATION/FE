"use client";

import Link from "next/link";
import { useMemo, useRef, useEffect, useState } from "react";
import Pagination from "@/components/ui/Pagination";
import { scrollToTop, usePageParam } from "@/hooks/usePageParam";
import { isViewportHeightLocked } from "@/hooks/useAdaptiveListRows";
import {
  AlertCircle,
  ExternalLink,
  Eye,
  Film,
  LockKeyhole,
  RefreshCw,
  ShoppingBag,
  X,
} from "lucide-react";
import CustomerSidebar from "@/components/layout/CustomerSidebar";
import Header from "@/components/layout/Header";
import { useGallery } from "@/features/character/context/GalleryContext";
import type { CustomerGalleryItem } from "@/lib/api/customerCharacters";
import { formatPrice } from "@/lib/currency";
import { ROUTES, productPath, orderPath, myCommissionPath } from "@/config/routes";

function formatPurchasedDate(value: string): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function useGalleryGridLayout(): {
  columns: 2 | 3 | 4;
  rows: number;
  pageSize: number;
  isViewportLocked: boolean;
  ready: boolean;
} {
  const [layout, setLayout] = useState<{
    columns: 2 | 3 | 4;
    rows: number;
    isViewportLocked: boolean;
    ready: boolean;
  }>({
    columns: 4,
    rows: 2,
    isViewportLocked: true,
    ready: false,
  });

  useEffect(() => {
    let timer: number | undefined;
    const compute = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const columns: 2 | 3 | 4 = width >= 1280 ? 4 : width >= 640 ? 3 : 2;
      const isDesktopSplit = width >= 1024;
      const isViewportLocked = isDesktopSplit && isViewportHeightLocked(height);
      // Match Storefront (/products) grid density: 2-3 rows on tall screens, 2 full rows on 16:9 laptops
      const rows = isViewportLocked
        ? Math.max(1, Math.min(3, Math.floor((Math.max(0, height - 276) + 12) / (236 + 12))))
        : 2;
      setLayout({ columns, rows, isViewportLocked, ready: true });
    };

    compute();
    const onResize = () => {
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(compute, 120);
    };
    window.addEventListener("resize", onResize);
    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return {
    columns: layout.columns,
    rows: layout.rows,
    pageSize: layout.columns * layout.rows,
    isViewportLocked: layout.isViewportLocked,
    ready: layout.ready,
  };
}

export default function GalleryPage() {
  const { ownedCharacters, activeSubscriptions, isLoading, error, refresh } = useGallery();
  const [previewItem, setPreviewItem] =
    useState<CustomerGalleryItem | null>(null);

  const activeSub = activeSubscriptions[0] ?? null;


  const { rows, pageSize, isViewportLocked, ready } = useGalleryGridLayout();
  const [page, setPage] = usePageParam();
  const gridRef = useRef<HTMLDivElement>(null);
  const totalPages = Math.max(1, Math.ceil(ownedCharacters.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pagedCharacters = useMemo(
    () => ownedCharacters.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [ownedCharacters, currentPage, pageSize],
  );

  // Clamp out-of-range URL page when resize increases pageSize
  useEffect(() => {
    if (!isLoading && ready && page > totalPages) {
      setPage(totalPages);
    }
  }, [isLoading, ready, page, totalPages, setPage]);

  // `?commissionId=<id>` (nút ở phòng chat commission): tới đúng trang và mở khung xem ảnh của tác phẩm đó.
  // Đọc từ window.location như usePageParam; chưa thấy thì giữ tham số để thử lại khi dữ liệu mới về.
  useEffect(() => {
    if (isLoading || !ready) return;
    const url = new URL(window.location.href);
    const target = Number(url.searchParams.get("commissionId"));
    if (!target) return;
    const index = ownedCharacters.findIndex(
      (item) => item.sourceType === "COMMISSION" && item.commissionId === target,
    );
    if (index < 0) return;
    // Bỏ tham số trước khi đổi trang, để tải lại trang không bật khung lần nữa.
    url.searchParams.delete("commissionId");
    window.history.replaceState(window.history.state, "", url);
    setPage(Math.floor(index / pageSize) + 1);
    setPreviewItem(ownedCharacters[index]);
  }, [isLoading, ready, ownedCharacters, pageSize, setPage]);

  const changePage = (next: number) => {
    setPage(next);
    if (!isViewportLocked) {
      scrollToTop(gridRef.current);
    }
  };

  return (
    <>
      <Header />
      <main className="viewport-lock-lg flex-1 bg-background py-5 text-text-main lg:py-3">
        <div className="flex w-full flex-col gap-5 px-4 lg:h-full lg:min-h-0 lg:flex-row lg:items-stretch lg:px-5">
          <div className="shrink-0">
            <CustomerSidebar />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-3 lg:h-full lg:min-h-0">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-black pb-2">
              <div className="min-w-0">
                <h1 className="pt-0.5 text-xl font-black uppercase leading-tight tracking-tight text-black sm:text-2xl">
                  Thư viện nhân vật ({ownedCharacters.length})
                </h1>
                <p className="text-xs font-medium text-text-muted">
                  Nhân vật Pixel Art bạn đã sở hữu hoặc nhận từ yêu cầu thiết kế riêng.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void refresh()}
                disabled={isLoading}
                className="btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-black uppercase"
              >
                <RefreshCw size={13} className={isLoading ? "animate-spin" : ""} />
                Làm mới
              </button>
            </div>

            {isLoading || !ready ? (
              <div
                aria-busy="true"
                className="grid min-h-0 flex-1 grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
                style={
                  isViewportLocked
                    ? { gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }
                    : undefined
                }
              >
                <span className="sr-only" role="status">
                  Đang tải thư viện nhân vật đã sở hữu...
                </span>
                {Array.from({ length: ready ? pageSize : 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    aria-hidden="true"
                    className="neo-box-no-hover flex h-full min-h-0 animate-pulse flex-col overflow-hidden bg-white p-0"
                  >
                    <div
                      className={`border-b-2 border-black bg-gray-200 ${isViewportLocked ? "min-h-[96px] flex-1" : "h-36 sm:h-40"
                        }`}
                    />
                    <div className="shrink-0 space-y-2 p-2.5">
                      <div className="h-4 w-2/3 bg-gray-200" />
                      <div className="h-3 w-1/2 bg-gray-100" />
                      <div className="h-12 w-full bg-gray-100" />
                      <div className="h-7 w-full bg-gray-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              <section
                role="alert"
                className="flex flex-1 flex-col items-center justify-center rounded-xs border border-red-200 bg-white p-8 text-center shadow-xs"
              >
                <AlertCircle className="mx-auto mb-3 text-red-500" size={34} />
                <h2 className="text-base font-black text-gray-900">
                  Không thể tải danh sách nhân vật
                </h2>
                <p className="mt-1.5 text-sm text-red-600">{error}</p>
                <button
                  type="button"
                  onClick={refresh}
                  className="btn-primary mt-5 inline-flex items-center gap-2 text-sm"
                >
                  <RefreshCw size={15} />
                  Thử lại
                </button>
              </section>
            ) : ownedCharacters.length === 0 ? (
              <section className="flex flex-1 flex-col items-center justify-center rounded-xs bg-white p-12 text-center shadow-xs">
                <LockKeyhole
                  className="mx-auto mb-3 text-primary-dark"
                  size={38}
                />
                <h2 className="text-xl font-black">Thư viện đang trống</h2>
                <p className="mt-2 text-sm text-text-muted">
                  Nhân vật đã thanh toán và bản thiết kế riêng đã chấp nhận sẽ xuất hiện ở đây.
                </p>
                <Link href={ROUTES.products} className="btn-primary mt-5 inline-block">
                  Khám phá nhân vật
                </Link>
              </section>
            ) : (
              <>
                <div
                  ref={gridRef}
                  className="grid min-h-0 flex-1 grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4"
                  style={
                    isViewportLocked && pagedCharacters.length > 0
                      ? { gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))` }
                      : undefined
                  }
                >
                  {pagedCharacters.map((item, idx) => {
                    const displayPrice =
                      item.unlockedBySubscription ||
                        item.purchasedPrice === null ||
                        item.purchasedPrice <= 0
                        ? "—"
                        : formatPrice(item.purchasedPrice);
                    return (
                      <article
                        key={item.sourceType === "COMMISSION" ? `commission-${item.commissionId}-${item.submissionId}` : `${item.orderId}-${item.storeProductId}-${item.characterId}-${idx}`}
                        className="neo-box-no-hover flex h-full min-h-0 flex-col overflow-hidden bg-white p-0"
                      >
                        <div
                          className={`relative w-full overflow-hidden border-b-2 border-black bg-[#090d14] ${isViewportLocked ? "min-h-[96px] flex-1" : "h-36 sm:h-40"
                            }`}
                        >
                          {item.previewGifUrl ? (
                            <img
                              src={item.previewGifUrl}
                              alt={item.characterName}
                              className="absolute inset-0 h-full w-full object-contain"
                              style={{ imageRendering: "pixelated" }}
                            />
                          ) : (
                            <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
                              <Film size={24} />
                              <span className="text-xs font-semibold">
                                Không có ảnh xem trước
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-col justify-between p-2">
                          <div>
                            <h2 className="line-clamp-1 pt-0.5 text-xs font-black uppercase leading-normal text-black">
                              {item.characterName}
                            </h2>
                            <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-text-muted">
                              {item.productName.replace(/^Commission\b/i, "Thiết kế riêng")}
                            </p>

                            <div className="mt-1 space-y-0.5 border-2 border-black/15 bg-[#f7fbf8] px-2 py-1 text-[11px]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-text-muted">Nguồn</span>
                                {item.sourceType === "COMMISSION" ? (
                                  <Link href={myCommissionPath(item.commissionId)} className="inline-flex items-center gap-1 font-black text-primary-ink hover:underline">
                                    Yêu cầu thiết kế #{item.commissionId}<ExternalLink size={10} />
                                  </Link>
                                ) : item.orderId !== null && item.orderId > 0 ? (
                                  <Link href={orderPath(item.orderId)} className="inline-flex items-center gap-1 font-black text-primary-ink hover:underline">
                                    Đơn #{item.orderId}<ExternalLink size={10} />
                                  </Link>
                                ) : item.unlockedBySubscription ? (
                                  <Link href={ROUTES.profile.subscriptions} className="inline-flex items-center gap-1 font-black text-primary-ink hover:underline">
                                    {activeSub?.subscriptionId ? `Gói #${activeSub.subscriptionId}` : "Gói hội viên"}
                                    <ExternalLink size={10} />
                                  </Link>
                                ) : (
                                  <span className="font-black text-primary-ink">Được cấp</span>
                                )}
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-text-muted">Giá</span>
                                <span className="font-mono font-black text-black tabular-nums">
                                  {displayPrice}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-text-muted">Ngày</span>
                                <span className="font-mono text-[10px] font-bold text-black tabular-nums">
                                  {formatPurchasedDate(item.purchasedAt)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="mt-1.5 flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="btn-primary flex flex-1 items-center justify-center gap-1 py-1! text-xs font-black uppercase"
                            >
                              <Eye size={13} />
                              Xem ảnh
                            </button>
                            {item.storeProductId !== null && <Link
                              href={productPath(item.storeProductId)}
                              prefetch={false}
                              className="btn-secondary inline-flex items-center justify-center gap-1 px-2.5! py-1! text-xs font-bold uppercase"
                              title="Xem sản phẩm trên cửa hàng"
                            >
                              <ShoppingBag size={13} />
                              Cửa hàng
                            </Link>}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={changePage}
                  totalItems={ownedCharacters.length}
                  pageSize={pageSize}
                  itemLabel="nhân vật"
                  ariaLabel="Phân trang thư viện nhân vật"
                  variant="neo"
                  alwaysShow
                  className="mt-auto shrink-0 py-2!"
                />
              </>
            )}
          </div>
        </div>
      </main>

      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="owned-character-preview-title"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-md border-2 border-black bg-white p-5 shadow-[6px_6px_0_0_#000]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b-2 border-black pb-3">
              <div className="min-w-0">
                <h2
                  id="owned-character-preview-title"
                  className="truncate pt-0.5 text-lg font-black uppercase leading-normal text-black"
                >
                  {previewItem.characterName}
                </h2>
                <p className="text-xs font-medium text-text-muted">
                  {previewItem.productName.replace(/^Commission\b/i, "Thiết kế riêng")}
                  {previewItem.sourceType === "COMMISSION"
                    ? ` · Yêu cầu thiết kế #${previewItem.commissionId}`
                    : previewItem.orderId !== null && previewItem.orderId > 0
                      ? ` · Đơn #${previewItem.orderId}`
                      : previewItem.unlockedBySubscription
                        ? ` · ${activeSub?.subscriptionId ? `Gói #${activeSub.subscriptionId}` : "Gói hội viên"}`
                        : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Đóng"
                className="border-2 border-black bg-white p-1 text-black hover:bg-gray-100"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 grid aspect-square w-full place-items-center overflow-hidden border-2 border-black bg-[#090d14] p-4">
              {previewItem.previewGifUrl ? (
                <img
                  src={previewItem.previewGifUrl}
                  alt={previewItem.characterName}
                  className="h-full w-full object-contain"
                  style={{ imageRendering: "pixelated" }}
                />
              ) : (
                <span className="text-xs font-semibold text-gray-400">
                  Không có ảnh xem trước
                </span>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
              <span>
                Thông số: <strong>{previewItem.frameCount ?? "—"}</strong>{" "}
                khung hình · <strong>{previewItem.frameDelayMs ?? "—"}</strong>{" "}
                ms/khung
              </span>
              <span>
                Giá:{" "}
                <strong>
                  {previewItem.unlockedBySubscription ||
                    previewItem.purchasedPrice === null ||
                    previewItem.purchasedPrice <= 0
                    ? "—"
                    : formatPrice(previewItem.purchasedPrice)}
                </strong>
              </span>
            </div>

            <div className="mt-4 flex justify-end gap-2 border-t border-gray-100 pt-3">
              {previewItem.orderId !== null && previewItem.orderId > 0 && (
                <Link
                  href={orderPath(previewItem.orderId)}
                  className="rounded-lg border border-gray-300 px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50"
                >
                  Xem đơn hàng #{previewItem.orderId}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="btn-primary text-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
