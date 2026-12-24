"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Clock,
  Film,
  Image as ImageIcon,
  Loader2,
  Monitor,
  Sun,
  Upload,
  User,
  X,
} from "lucide-react";
import StoreModal from "./StoreModal";
import CategoryTagSelector from "./CategoryTagSelector";
import ReviewVideoField from "./ReviewVideoField";
import StatusBadge from "./StatusBadge";
import { formatDateTime } from "../format";
import type { StoreProductStatus } from "../types";
import { apiUpdateProductStatus, apiUpdateStoreProduct, fetchStoreTags } from "@/lib/api/products";
import { uploadMediaFile, type MediaPurposeType } from "@/lib/api/media";
import type { TagItem, UpdateStoreProductRequest } from "@/api_client";
import { formatPrice } from "@/lib/currency";
import MoneyInput from "@/components/ui/MoneyInput";
import { reviewVideoError, reviewVideoUpdate } from "@/lib/youtube";

export interface EditableProductData {
  id: string | number;
  productType?: "LED" | "CHARACTER" | "BUNDLE" | "SUBSCRIPTION";
  productName: string;
  basePrice: number;
  description?: string;
  thumbnailUrl?: string;
  galleryUrls?: string[];
  reviewVideoUrl?: string | null;
  tags?: Array<string | TagItem>;
}

export interface CharacterReviewContext {
  creatorName?: string;
  creatorEmail?: string | null;
  previewGifUrl?: string | null;
  frameCount?: number | null;
  frameDelayMs?: number | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  status?: StoreProductStatus;
}

const SUGGESTED_CHARACTER_PRICES = [15000, 25000, 30000, 49000, 99000];

function resolveProductMediaPurpose(
  productType?: EditableProductData["productType"],
): MediaPurposeType {
  switch (productType) {
    case "LED":
      return "PRODUCT_LED";
    case "BUNDLE":
      return "PRODUCT_BUNDLE";
    case "SUBSCRIPTION":
      return "PRODUCT_SUBSCRIPTION";
    case "CHARACTER":
      return "CHARACTER_ASSET";
    default:
      return "STORE_PRODUCT";
  }
}

interface EditStoreProductModalProps {
  product: EditableProductData;
  mode?: "edit" | "approve" | "republish";
  creatorName?: string;
  reviewInfo?: CharacterReviewContext;
  previewFallbackUrl?: string;
  onClose: () => void;
  onSuccess: (productName: string, savedPrice?: number) => void;
}

export default function EditStoreProductModal({
  product,
  mode = "edit",
  creatorName,
  reviewInfo,
  previewFallbackUrl,
  onClose,
  onSuccess,
}: EditStoreProductModalProps) {
  const isApproveMode = mode === "approve";
  const isRepublishMode = mode === "republish";
  const isPublishFlow = isApproveMode || isRepublishMode;
  const resolvedCreatorName = reviewInfo?.creatorName || creatorName || "Designer Studio";
  const resolvedCreatorEmail = reviewInfo?.creatorEmail || null;
  const initialHttpThumb =
    product.thumbnailUrl && /^https?:\/\/\S+$/i.test(product.thumbnailUrl.trim())
      ? product.thumbnailUrl.trim()
      : "";
  const [productName, setProductName] = useState(product.productName);
  const [basePrice, setBasePrice] = useState<string>(
    isApproveMode
      ? product.basePrice > 0
        ? String(product.basePrice)
        : ""
      : String(product.basePrice ?? 0),
  );
  const [description, setDescription] = useState(product.description ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(initialHttpThumb);
  const [galleryUrlsText, setGalleryUrlsText] = useState(
    (product.galleryUrls ?? []).filter((u) => /^https?:\/\/\S+$/i.test(u.trim())).join("\n"),
  );

  const initialReviewVideo = product.reviewVideoUrl ?? "";
  const [reviewVideoUrl, setReviewVideoUrl] = useState(initialReviewVideo);

  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string>(
    initialHttpThumb || reviewInfo?.previewGifUrl || previewFallbackUrl || product.thumbnailUrl || "",
  );
  const [darkLedPreview, setDarkLedPreview] = useState(true);
  const [measuredDims, setMeasuredDims] = useState<{ width: number; height: number } | null>(null);

  const [availableTags, setAvailableTags] = useState<TagItem[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaPurpose = resolveProductMediaPurpose(product.productType);

  const handleThumbnailFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingThumbnail(true);
    setError(null);
    try {
      const res = await uploadMediaFile(file, mediaPurpose);
      setThumbnailUrl(res.publicUrl);
      setThumbnailPreviewUrl(res.localPreviewUrl || res.publicUrl);
    } catch (err: any) {
      setError(err?.message || "Không thể tải ảnh thumbnail lên. Vui lòng thử lại.");
    } finally {
      setIsUploadingThumbnail(false);
      if (thumbnailInputRef.current) {
        thumbnailInputRef.current.value = "";
      }
    }
  };

  const handleGalleryFilesChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsUploadingGallery(true);
    setError(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const res = await uploadMediaFile(file, mediaPurpose);
        if (res.publicUrl) {
          uploadedUrls.push(res.publicUrl);
        }
      }
      setGalleryUrlsText((prev) => {
        const existing = prev.trim();
        const joined = uploadedUrls.join("\n");
        return existing ? `${existing}\n${joined}` : joined;
      });
    } catch (err: any) {
      setError(err?.message || "Không thể tải các ảnh gallery lên. Vui lòng thử lại.");
    } finally {
      setIsUploadingGallery(false);
      if (galleryInputRef.current) {
        galleryInputRef.current.value = "";
      }
    }
  };

  const handleRemoveGalleryUrl = (indexToRemove: number) => {
    const currentList = galleryUrlsText
      .split(/[\n,]/)
      .map((u) => u.trim())
      .filter((u) => u.length > 0);
    const updated = currentList.filter((_, idx) => idx !== indexToRemove);
    setGalleryUrlsText(updated.join("\n"));
  };

  useEffect(() => {
    let cancelled = false;
    fetchStoreTags().then((tags) => {
      if (cancelled) return;
      setAvailableTags(tags);
      // Pre-select tags matching product.tags by name
      if (product.tags && product.tags.length > 0) {
        const tagNames = product.tags.map((t) => (typeof t === "string" ? t : t.name));
        const matchingIds = tags
          .filter((t) => t.name && tagNames.includes(t.name))
          .map((t) => t.tagId!)
          .filter(Boolean);
        setSelectedTagIds(matchingIds);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [product.tags]);

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    );
  };

  const handleTagCreated = (created: TagItem) => {
    setAvailableTags((prev) =>
      prev.some((t) => t.tagId === created.tagId) ? prev : [...prev, created],
    );
    if (created.tagId) {
      setSelectedTagIds((prev) =>
        prev.includes(created.tagId!) ? prev : [...prev, created.tagId!],
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = productName.trim();
    if (!trimmedName) {
      setError("Vui lòng nhập tên sản phẩm.");
      return;
    }

    const trimmedPrice = basePrice.trim();
    const priceNum = Number(trimmedPrice);
    if (
      trimmedPrice === "" ||
      !/^\d{1,10}(?:\.\d{1,2})?$/.test(trimmedPrice) ||
      !Number.isFinite(priceNum) ||
      priceNum < 0
    ) {
      setError("Vui lòng nhập giá bán cơ bản hợp lệ (lớn hơn hoặc bằng 0 VND).");
      return;
    }

    const trimmedThumb = thumbnailUrl.trim();
    if (trimmedThumb && !/^https?:\/\/\S+$/i.test(trimmedThumb)) {
      setError("Đường dẫn ảnh đại diện phải là URL HTTP/HTTPS hợp lệ.");
      return;
    }

    const galleryUrls = galleryUrlsText
      .split(/[\n,]/)
      .map((url) => url.trim())
      .filter((url) => url.length > 0);
    if (galleryUrls.some((url) => !/^https?:\/\/\S+$/i.test(url))) {
      setError("Mỗi đường dẫn trong thư viện ảnh phải là URL HTTP/HTTPS hợp lệ.");
      return;
    }

    const videoError = product.productType === "LED" ? reviewVideoError(reviewVideoUrl) : null;
    if (videoError) {
      setError(videoError);
      return;
    }

    const payload: UpdateStoreProductRequest = {
      productName: trimmedName,
      basePrice: priceNum,
      description: description.trim() || undefined,
      thumbnailUrl: trimmedThumb || undefined,
      galleryUrls: galleryUrls.length > 0 ? galleryUrls : undefined,
      tagIds: selectedTagIds,
      reviewVideoUrl:
        product.productType === "LED"
          ? reviewVideoUpdate(reviewVideoUrl, initialReviewVideo)
          : undefined,
    };

    const numericId = Number(product.id);
    if (!Number.isFinite(numericId) || numericId <= 0) {
      setError("Mã sản phẩm không hợp lệ.");
      return;
    }

    setIsSubmitting(true);
    try {
      await apiUpdateStoreProduct(numericId, payload);
      if (isPublishFlow) {
        await apiUpdateProductStatus(numericId, "PUBLISHED");
      }
      onSuccess(trimmedName, priceNum);
      onClose();
    } catch (err: any) {
      const message =
        err?.response?.data?.message ||
        err?.message ||
        (isRepublishMode
          ? "Mở bán lại sản phẩm thất bại. Vui lòng thử lại."
          : isApproveMode
            ? "Xét duyệt mở bán sản phẩm thất bại. Vui lòng thử lại."
            : "Cập nhật sản phẩm thất bại. Vui lòng thử lại.");
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const reviewPreviewSrc =
    reviewInfo?.previewGifUrl || thumbnailPreviewUrl || thumbnailUrl || previewFallbackUrl || "";
  const frameCount = reviewInfo?.frameCount ?? null;
  const frameDelayMs = reviewInfo?.frameDelayMs ?? null;
  const isAnimated = frameCount != null && frameCount > 1;
  const fps =
    isAnimated && frameDelayMs != null && frameDelayMs > 0
      ? Math.round((1000 / frameDelayMs) * 10) / 10
      : null;
  const loopDurationSec =
    isAnimated && frameCount != null && frameDelayMs != null && frameDelayMs > 0
      ? Math.round((frameCount * frameDelayMs) / 100) / 10
      : null;

  return (
    <StoreModal
      title={
        isRepublishMode
          ? `Mở bán lại sản phẩm #${product.id}`
          : isApproveMode
            ? `Duyệt và mở bán nhân vật #${product.id}`
            : `Chỉnh sửa sản phẩm #${product.id}`
      }
      badge={
        isRepublishMode
          ? "MỞ BÁN LẠI"
          : isApproveMode
            ? "DUYỆT MỞ BÁN"
            : "CHỈNH SỬA SẢN PHẨM"
      }
      description={
        isRepublishMode
          ? "Kiểm tra lại thông tin, tinh chỉnh giá hoặc thẻ phân loại nếu cần trước khi mở bán lại trên cửa hàng."
          : isApproveMode
            ? "Kiểm tra bản vẽ từ nhà thiết kế, xét giá niêm yết và tinh chỉnh thông tin trước khi duyệt mở bán."
            : "Chỉ dành cho Manager: Cập nhật thông tin chi tiết sản phẩm trên Store."
      }
      onClose={onClose}
      busy={isSubmitting}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn-secondary px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="btn-primary inline-flex items-center gap-2 px-5 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            {isSubmitting ? (
              <Loader2 size={15} className="animate-spin" aria-hidden="true" />
            ) : isPublishFlow ? (
              <Check size={15} aria-hidden="true" />
            ) : null}
            {isRepublishMode
              ? "Xác nhận mở bán lại"
              : isApproveMode
                ? "Duyệt & Mở bán"
                : "Lưu thay đổi"}
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-sm">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 border-2 border-black bg-[#fee2e2] p-3 text-xs font-bold text-black shadow-[2px_2px_0_0_#000]"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Khối thẩm định nhanh bản vẽ nhân vật cho Manager */}
        {product.productType === "CHARACTER" && (
          <div className="border-2 border-black bg-[#f7fbf8] p-3.5 shadow-[3px_3px_0_0_#000]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-black/15 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-black">
                  Thông tin thẩm định nhân vật
                </span>
              </div>
              <div className="flex items-center gap-2">
                {reviewInfo?.status && <StatusBadge status={reviewInfo.status} />}
                <button
                  type="button"
                  onClick={() => setDarkLedPreview((prev) => !prev)}
                  className="inline-flex cursor-pointer items-center gap-1 border border-black bg-white px-2 py-0.5 text-[10px] font-black uppercase text-black shadow-[1px_1px_0_0_#000] hover:bg-gray-100"
                  title="Chuyển nền xem trước (màn LED tối / nền sáng)"
                >
                  {darkLedPreview ? (
                    <>
                      <Sun size={11} aria-hidden="true" /> Nền sáng
                    </>
                  ) : (
                    <>
                      <Monitor size={11} aria-hidden="true" /> Nền LED tối
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              {/* Khung xem trước bản vẽ GIF */}
              <div
                className={`relative flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden border-2 border-black shadow-[3px_3px_0_0_#000] ${darkLedPreview ? "bg-[#111111]" : "bg-white"
                  }`}
              >
                {reviewPreviewSrc ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={reviewPreviewSrc}
                    alt={`Xem trước ${productName}`}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                        setMeasuredDims({
                          width: img.naturalWidth,
                          height: img.naturalHeight,
                        });
                      }
                    }}
                    className="h-full w-full object-contain p-1.5 [image-rendering:pixelated]"
                  />
                ) : (
                  <ImageIcon size={28} className="text-text-muted" aria-hidden="true" />
                )}
                <span className="absolute bottom-1 right-1 border border-black bg-white/95 px-1.5 py-0.2 text-[9px] font-black uppercase text-black">
                  GIF
                </span>
              </div>

              {/* Thông tin tác giả, thời gian & thông số bản vẽ */}
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="border border-black/25 bg-white px-2.5 py-2">
                  <span className="flex items-center gap-1 text-[10px] font-black uppercase text-text-muted">
                    <User size={11} aria-hidden="true" /> Nhà thiết kế
                  </span>
                  <p className="mt-0.5 truncate text-xs font-black text-black">
                    {resolvedCreatorName}
                  </p>
                  {resolvedCreatorEmail && (
                    <p className="truncate text-[11px] font-medium text-text-muted">
                      {resolvedCreatorEmail}
                    </p>
                  )}
                </div>

                <div className="border border-black/25 bg-white px-2.5 py-2">
                  <span className="flex items-center gap-1 text-[10px] font-black uppercase text-text-muted">
                    <Clock size={11} aria-hidden="true" /> Thời gian cập nhật
                  </span>
                  <p className="mt-0.5 text-xs font-black text-black tabular-nums">
                    {reviewInfo?.updatedAt
                      ? formatDateTime(reviewInfo.updatedAt)
                      : reviewInfo?.createdAt
                        ? formatDateTime(reviewInfo.createdAt)
                        : "—"}
                  </p>
                  {reviewInfo?.createdAt && reviewInfo?.updatedAt && reviewInfo.createdAt !== reviewInfo.updatedAt && (
                    <p className="text-[11px] font-medium text-text-muted tabular-nums">
                      Gửi lúc: {formatDateTime(reviewInfo.createdAt)}
                    </p>
                  )}
                </div>

                <div className="border border-black/25 bg-white px-2.5 py-2 sm:col-span-2">
                  <span className="flex items-center gap-1 text-[10px] font-black uppercase text-text-muted">
                    <Film size={11} aria-hidden="true" /> Thông số bản vẽ LED
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] font-black uppercase text-black tabular-nums">
                    <span className="border border-black bg-primary/25 px-2 py-0.5">
                      {isAnimated
                        ? `Ảnh động · ${frameCount} khung hình`
                        : frameCount === 1
                          ? "Ảnh tĩnh · 1 khung hình"
                          : "Định dạng GIF"}
                    </span>
                    {measuredDims && (
                      <span className="border border-black bg-gray-100 px-2 py-0.5">
                        {measuredDims.width}×{measuredDims.height}px
                      </span>
                    )}
                    {fps != null && (
                      <span className="border border-black bg-gray-100 px-2 py-0.5">
                        {frameDelayMs} ms/khung (~{fps} FPS)
                      </span>
                    )}
                    {loopDurationSec != null && (
                      <span className="border border-black bg-gray-100 px-2 py-0.5">
                        Chu kỳ ~{loopDurationSec}s
                      </span>
                    )}
                    <span className="border border-black bg-[#fef08a] px-2 py-0.5">
                      {selectedTagIds.length} thẻ phân loại
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {isPublishFlow && (
          <div className="border-2 border-black bg-[#eef8f0] p-3 text-xs font-medium text-black">
            <span className="font-black uppercase">
              {isRepublishMode ? "Mở bán lại:" : "Duyệt mở bán:"}
            </span>{" "}
            Kiểm tra bản vẽ, xét giá niêm yết và tinh chỉnh tên, mô tả hoặc thẻ phân loại nếu cần. Khi xác nhận, sản phẩm sẽ chuyển ngay sang trạng thái <strong className="font-black">Đang bán</strong>.
          </div>
        )}

        {/* Tên & Giá */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
              Tên sản phẩm <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              className="w-full border-2 border-black bg-gray-50 px-3 py-2 text-sm font-bold text-black focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
              {isPublishFlow ? "Giá bán niêm yết (VND)" : "Giá bán cơ bản (VND)"}{" "}
              <span className="text-red-600">*</span>
            </label>
            <MoneyInput
              required
              autoFocus={isApproveMode}
              placeholder={isApproveMode ? "Nhập giá bán (VD: 49.000)" : undefined}
              max={9999999999.99}
              value={basePrice}
              onValueChange={setBasePrice}
              className="w-full border-2 border-black bg-gray-50 px-3 py-2 text-sm font-black text-primary-ink tabular-nums focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
            />
            {isPublishFlow && (
              <div className="mt-1.5 space-y-1.5">
                {product.productType === "CHARACTER" && (
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[10px] font-bold uppercase text-text-muted">Chọn nhanh:</span>
                    {SUGGESTED_CHARACTER_PRICES.map((preset) => {
                      const active = Number(basePrice.trim()) === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setBasePrice(String(preset))}
                          className={`cursor-pointer border border-black px-1.5 py-0.5 text-[10px] font-black tabular-nums transition-colors ${active
                            ? "bg-primary text-black shadow-[1px_1px_0_0_#000]"
                            : "bg-white text-black hover:bg-primary/20"
                            }`}
                        >
                          {preset / 1000}k
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="flex items-center justify-between text-[11px] font-medium text-text-muted">
                  <span>Nhập 0 nếu muốn phát hành miễn phí.</span>
                  {basePrice.trim() !== "" &&
                    /^\d{1,10}(?:\.\d{1,2})?$/.test(basePrice.trim()) && (
                      <span className="font-black text-primary-ink tabular-nums">
                        {formatPrice(Number(basePrice.trim()))}
                      </span>
                    )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mô tả */}
        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
            Mô tả sản phẩm
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full border-2 border-black bg-gray-50 px-3 py-2 text-sm font-medium text-black focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
          />
        </div>

        {/* Thumbnail & Gallery */}
        <div className="space-y-4 border-2 border-black bg-white p-4 shadow-[2px_2px_0_0_#000]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2">
            <h4 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black">
              <ImageIcon size={15} className="text-primary-ink" aria-hidden="true" /> Hình ảnh sản phẩm (Thumbnail &amp; Thư viện ảnh)
            </h4>
            <span className="border border-black bg-gray-100 px-2 py-0.5 text-[10px] font-black uppercase text-black">
              PNG, JPG, WEBP, GIF
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* THUMBNAIL */}
            <div className="flex flex-col gap-2.5 border-2 border-black bg-gray-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-black uppercase tracking-wide text-black">
                  Ảnh đại diện (Thumbnail)
                </label>
                <button
                  type="button"
                  disabled={isUploadingThumbnail}
                  onClick={() => thumbnailInputRef.current?.click()}
                  className="btn-secondary inline-flex items-center gap-1 px-2.5! py-1! text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000]"
                >
                  {isUploadingThumbnail ? (
                    <>
                      <Loader2 size={12} className="animate-spin" aria-hidden="true" /> Đang tải...
                    </>
                  ) : (
                    <>
                      <Upload size={12} aria-hidden="true" /> Chọn ảnh từ máy
                    </>
                  )}
                </button>
                <input
                  ref={thumbnailInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={handleThumbnailFileChosen}
                />
              </div>

              {/* Preview Thumbnail */}
              {(thumbnailPreviewUrl || thumbnailUrl) && (
                <div className="relative mt-1 flex items-center gap-3 border-2 border-black bg-white p-2">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden border-2 border-black bg-gray-50">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbnailPreviewUrl || thumbnailUrl}
                      alt="Thumbnail Preview"
                      className="h-full w-full object-contain [image-rendering:pixelated]"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-black">
                      {thumbnailUrl || "Ảnh đã tải lên"}
                    </p>
                    <p className="text-[11px] font-medium text-text-muted">
                      Đã gán làm ảnh đại diện sản phẩm
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setThumbnailUrl("");
                      setThumbnailPreviewUrl("");
                    }}
                    title="Xóa ảnh này"
                    aria-label="Xóa ảnh đại diện"
                    className="btn-secondary p-1! shadow-[1px_1px_0_0_#000]"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
              )}

              <div>
                <span className="text-[11px] font-bold text-text-muted">Hoặc nhập trực tiếp URL ảnh:</span>
                <input
                  type="text"
                  value={thumbnailUrl}
                  onChange={(e) => {
                    setThumbnailUrl(e.target.value);
                    setThumbnailPreviewUrl(e.target.value);
                  }}
                  placeholder="https://cdn.lumintra.com/products/matrix.png"
                  className="mt-1 w-full border-2 border-black bg-white px-2.5 py-1.5 text-xs font-semibold text-black focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
                />
              </div>
            </div>

            {/* GALLERY */}
            <div className="flex flex-col gap-2.5 border-2 border-black bg-gray-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-black uppercase tracking-wide text-black">
                  Thư viện ảnh (Gallery)
                </label>
                <button
                  type="button"
                  disabled={isUploadingGallery}
                  onClick={() => galleryInputRef.current?.click()}
                  className="btn-secondary inline-flex items-center gap-1 px-2.5! py-1! text-[11px] font-black uppercase shadow-[2px_2px_0_0_#000]"
                >
                  {isUploadingGallery ? (
                    <>
                      <Loader2 size={12} className="animate-spin" aria-hidden="true" /> Đang tải...
                    </>
                  ) : (
                    <>
                      <Upload size={12} aria-hidden="true" /> Tải nhiều ảnh từ máy
                    </>
                  )}
                </button>
                <input
                  ref={galleryInputRef}
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={handleGalleryFilesChosen}
                />
              </div>

              {/* Preview Gallery List */}
              {(() => {
                const galleryList = galleryUrlsText
                  .split(/[\n,]/)
                  .map((u) => u.trim())
                  .filter((u) => u.length > 0);
                if (galleryList.length === 0) return null;
                return (
                  <div className="mt-1 flex flex-wrap gap-2 border-2 border-black bg-white p-2">
                    {galleryList.map((url, idx) => (
                      <div
                        key={idx}
                        className="group relative h-14 w-14 overflow-hidden border-2 border-black bg-gray-50"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Gallery ${idx + 1}`}
                          className="h-full w-full object-contain [image-rendering:pixelated]"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveGalleryUrl(idx)}
                          className="absolute right-0.5 top-0.5 border border-black bg-black/80 p-0.5 text-white transition hover:bg-red-600"
                          title="Xóa ảnh"
                          aria-label={`Xóa ảnh thư viện ${idx + 1}`}
                        >
                          <X size={11} aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })()}

              <div>
                <span className="text-[11px] font-bold text-text-muted">Hoặc dán danh sách URL (mỗi dòng 1 link):</span>
                <textarea
                  rows={2}
                  value={galleryUrlsText}
                  onChange={(e) => setGalleryUrlsText(e.target.value)}
                  placeholder="https://.../img1.png&#10;https://.../img2.png"
                  className="mt-1 w-full border-2 border-black bg-white px-2.5 py-1.5 text-xs font-semibold text-black focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
                />
              </div>
            </div>
          </div>
        </div>

        {product.productType === "LED" && (
          <ReviewVideoField value={reviewVideoUrl} onChange={setReviewVideoUrl} />
        )}

        {/* Tags */}
        <CategoryTagSelector
          availableTags={availableTags}
          selectedTagIds={selectedTagIds}
          label="Thẻ phân loại sản phẩm"
          onToggleTag={toggleTag}
          onTagCreated={handleTagCreated}
        />
      </form>
    </StoreModal>
  );
}
