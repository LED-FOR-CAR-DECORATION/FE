"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Crown,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import StoreModal from "./StoreModal";
import CategoryTagSelector from "./CategoryTagSelector";
import { fetchStoreTags } from "@/lib/api/products";
import { uploadMediaFile } from "@/lib/api/media";
import {
  apiCreateSubscription,
  formatSubscriptionApiError,
  type SubscriptionDetailResult,
} from "@/lib/api/subscriptions";
import type { TagItem } from "@/api_client";
import MoneyInput from "@/components/ui/MoneyInput";
import SubscriptionDurationFields, {
  draftFromParts,
  parseDurationDraft,
  type DurationDraft,
} from "./SubscriptionDurationFields";
import {
  MAX_DURATION_SECONDS,
  SECONDS_PER_DAY,
  durationToSeconds,
  formatDuration,
  planDurationSeconds,
  splitDuration,
} from "@/lib/subscriptionDuration";
import MemberTierPicker from "./MemberTierPicker";
import { benefitTier, type MemberTier } from "@/features/membership/tier";
import { fromApiTier, toApiTier } from "@/features/membership/tierSettings";

interface CreateSubscriptionModalProps {
  onClose: () => void;
  onSuccess: (created: SubscriptionDetailResult) => void;
  onBackToTypeSelect?: () => void;
}

export default function CreateSubscriptionModal({
  onClose,
  onSuccess,
  onBackToTypeSelect,
}: CreateSubscriptionModalProps) {
  const [planName, setPlanName] = useState("");
  const [planCode, setPlanCode] = useState("");
  const [basePrice, setBasePrice] = useState<string>("199000");
  const [description, setDescription] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState("");
  const [galleryUrlsText, setGalleryUrlsText] = useState("");
  const [isLifetime, setIsLifetime] = useState(false);
  const [durationDraft, setDurationDraft] = useState<DurationDraft>(() =>
    draftFromParts(splitDuration(30 * SECONDS_PER_DAY)),
  );
  const parsedDraft = parseDurationDraft(durationDraft);
  const totalDraftSeconds = typeof parsedDraft === "string" ? null : durationToSeconds(parsedDraft);
  const [maxMobileProfiles, setMaxMobileProfiles] = useState<string>("5");
  const [maxDiyDesigns, setMaxDiyDesigns] = useState<string>("5");
  const [maxCommissionRevisions, setMaxCommissionRevisions] = useState<string>("3");
  const [memberTier, setMemberTier] = useState<MemberTier | null>(null);
  const autoTier = benefitTier({
    maxMobileProfiles: Number(maxMobileProfiles) || 3,
    maxDiyDesigns: Number(maxDiyDesigns) || 3,
    maxCommissionRevisions: Number(maxCommissionRevisions) || 0,
  });

  const [availableTags, setAvailableTags] = useState<TagItem[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(true);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingThumbnail, setIsUploadingThumbnail] = useState(false);
  const [isUploadingGallery, setIsUploadingGallery] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setIsLoadingTags(true);
    fetchStoreTags()
      .then((tags) => {
        if (!cancelled) setAvailableTags(tags);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingTags(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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

  const handleThumbnailFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingThumbnail(true);
    setError(null);
    try {
      const res = await uploadMediaFile(file, "PRODUCT_SUBSCRIPTION");
      setThumbnailUrl(res.publicUrl);
      setThumbnailPreviewUrl(res.localPreviewUrl || res.publicUrl);
    } catch (err: any) {
      setError(err?.message || "Không thể tải ảnh đại diện lên.");
    } finally {
      setIsUploadingThumbnail(false);
      if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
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
        const res = await uploadMediaFile(file, "PRODUCT_SUBSCRIPTION");
        if (res.publicUrl) uploadedUrls.push(res.publicUrl);
      }
      setGalleryUrlsText((prev) => {
        const existing = prev.trim();
        const joined = uploadedUrls.join("\n");
        return existing ? `${existing}\n${joined}` : joined;
      });
    } catch (err: any) {
      setError(err?.message || "Không thể tải thư viện ảnh lên.");
    } finally {
      setIsUploadingGallery(false);
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  };

  const handleRemoveGalleryUrl = (indexToRemove: number) => {
    const list = galleryUrlsText
      .split(/[\n,]/)
      .map((u) => u.trim())
      .filter((u) => u.length > 0);
    setGalleryUrlsText(list.filter((_, idx) => idx !== indexToRemove).join("\n"));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedName = planName.trim();
    const trimmedCode = planCode.trim();
    if (!trimmedName) {
      setError("Vui lòng nhập tên gói hội viên (planName).");
      return;
    }
    if (!trimmedCode) {
      setError("Vui lòng nhập mã gói hội viên (planCode).");
      return;
    }

    const parsedPrice = Number(basePrice);
    if (basePrice.trim() === "" || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError("Giá bán phải là số lớn hơn hoặc bằng 0 VND.");
      return;
    }

    const parsedBonusRevisions =
      maxCommissionRevisions.trim() === "" ? 0 : Number(maxCommissionRevisions);
    if (
      !Number.isInteger(parsedBonusRevisions) ||
      parsedBonusRevisions < 0 ||
      parsedBonusRevisions > 100
    ) {
      setError("Số lượt chỉnh sửa miễn phí cộng thêm mỗi đơn thiết kế riêng phải là số nguyên từ 0 đến 100.");
      return;
    }

    const parsedMobileProfiles =
      maxMobileProfiles.trim() === "" ? 3 : Number(maxMobileProfiles);
    if (
      !Number.isInteger(parsedMobileProfiles) ||
      parsedMobileProfiles < 3 ||
      parsedMobileProfiles > 100
    ) {
      setError("Số lượng mẫu chữ tối đa trên ứng dụng điện thoại phải là số nguyên từ 3 đến 100.");
      return;
    }

    const parsedDiyDesigns =
      maxDiyDesigns.trim() === "" ? 3 : Number(maxDiyDesigns);
    if (
      !Number.isInteger(parsedDiyDesigns) ||
      parsedDiyDesigns < 3 ||
      parsedDiyDesigns > 100
    ) {
      setError("Số bản DIY tự vẽ tối đa trên ứng dụng điện thoại phải là số nguyên từ 3 đến 100.");
      return;
    }

    if (parsedBonusRevisions <= 0 && parsedMobileProfiles <= 3 && parsedDiyDesigns <= 3) {
      setError(
        "Gói hội viên cần mở rộng trên 3 mẫu chữ, trên 3 bản DIY tự vẽ trên ứng dụng điện thoại, hoặc cộng thêm lượt chỉnh sửa miễn phí > 0.",
      );
      return;
    }

    let parsedDuration: number | null = null;
    if (!isLifetime) {
      const parts = parseDurationDraft(durationDraft);
      if (typeof parts === "string") {
        setError(parts);
        return;
      }
      const totalSeconds = durationToSeconds(parts);
      if (totalSeconds <= 0 || totalSeconds > MAX_DURATION_SECONDS) {
        setError("Thời hạn gói phải lớn hơn 0 và không quá 10 năm.");
        return;
      }
      parsedDuration = totalSeconds;
    }

    const rawThumb = thumbnailUrl.trim();
    const resolvedThumb =
      rawThumb.startsWith("/") && typeof window !== "undefined"
        ? `${window.location.origin}${rawThumb}`
        : rawThumb;
    if (resolvedThumb) {
      if (resolvedThumb.length > 500 || !/^https?:\/\/\S+$/i.test(resolvedThumb)) {
        setError("Ảnh đại diện phải là đường dẫn http://, https:// hoặc /images/... và tối đa 500 ký tự.");
        return;
      }
    }

    const rawGallery = galleryUrlsText
      .split(/[\n,]/)
      .map((u) => u.trim())
      .filter((u) => u.length > 0);
    const resolvedGallery: string[] = [];
    for (let i = 0; i < rawGallery.length; i += 1) {
      const candidate =
        rawGallery[i].startsWith("/") && typeof window !== "undefined"
          ? `${window.location.origin}${rawGallery[i]}`
          : rawGallery[i];
      if (candidate.length > 500 || !/^https?:\/\/\S+$/i.test(candidate)) {
        setError(`Ảnh thư viện #${i + 1} phải là đường dẫn http://, https:// hoặc /images/... hợp lệ.`);
        return;
      }
      resolvedGallery.push(candidate);
    }

    setIsSubmitting(true);
    try {
      const created = await apiCreateSubscription({
        planName: trimmedName,
        planCode: trimmedCode,
        basePrice: parsedPrice,
        description: description.trim() || undefined,
        thumbnailUrl: resolvedThumb || undefined,
        galleryUrls: resolvedGallery.length > 0 ? resolvedGallery : undefined,
        isLifetime,
        durationSeconds: parsedDuration,
        // Whole days are also sent so a backend without durationSeconds still accepts the plan.
        durationDays:
          parsedDuration != null && parsedDuration % SECONDS_PER_DAY === 0
            ? parsedDuration / SECONDS_PER_DAY
            : null,
        allAccessCharacters: false,
        maxCommissionRevisions: parsedBonusRevisions,
        maxMobileProfiles: parsedMobileProfiles,
        maxDiyDesigns: parsedDiyDesigns,
        tagIds: selectedTagIds.length > 0 ? selectedTagIds : undefined,
        memberTier: memberTier ? toApiTier(memberTier) : null,
      });
      onSuccess(created);
    } catch (err) {
      setError(formatSubscriptionApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <StoreModal
      onClose={onClose}
      title="Tạo Gói hội viên"
      badge="TẠO GÓI HỘI VIÊN"
      description="Gói hội viên mới sẽ được tự động mở bán ngay trên Cửa hàng sau khi tạo."
      icon={<Crown size={18} />}
      iconBoxClassName="bg-[#e9d5ff]"
      busy={isSubmitting}
      size="lg"
      footer={
        <>
          {onBackToTypeSelect && (
            <button
              type="button"
              onClick={onBackToTypeSelect}
              disabled={isSubmitting}
              className="btn-secondary mr-auto inline-flex items-center gap-1.5 px-3.5! py-2! text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              Đổi loại gói
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="btn-secondary px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            Hủy
          </button>
          <button
            type="submit"
            form="create-subscription-form"
            disabled={isSubmitting || isUploadingThumbnail || isUploadingGallery}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_0_#000]"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={15} className="animate-spin" aria-hidden="true" /> Đang tạo gói...
              </>
            ) : (
              <>
                <Crown size={15} aria-hidden="true" /> Tạo &amp; Mở bán gói hội viên
              </>
            )}
          </button>
        </>
      }
    >
      <form id="create-subscription-form" onSubmit={handleSubmit} className="space-y-4 text-sm">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 border-2 border-black bg-[#fee2e2] p-3 text-xs font-bold text-black shadow-[2px_2px_0_0_#000]"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-700" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Cấu hình quyền lợi gói hội viên */}
        <div className="border-2 border-black bg-white p-4 shadow-[2px_2px_0_0_#000]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label className="block text-xs font-black uppercase tracking-wider text-black">
              Quyền lợi gói hội viên
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
                Mẫu chữ trên điện thoại (tối đa)
              </label>
              <input
                type="number"
                min={3}
                max={100}
                step={1}
                value={maxMobileProfiles}
                onChange={(e) => setMaxMobileProfiles(e.target.value)}
                placeholder="VD: 5, 10, 20"
                className="w-full border-2 border-black bg-gray-50 px-3 py-2 text-sm font-bold text-black tabular-nums focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
                Bản DIY tự vẽ trên điện thoại (tối đa)
              </label>
              <input
                type="number"
                min={3}
                max={100}
                step={1}
                value={maxDiyDesigns}
                onChange={(e) => setMaxDiyDesigns(e.target.value)}
                placeholder="VD: 5, 10, 20"
                className="w-full border-2 border-black bg-gray-50 px-3 py-2 text-sm font-bold text-black tabular-nums focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
                Lượt sửa cộng thêm / đơn thiết kế riêng
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={maxCommissionRevisions}
                onChange={(e) => setMaxCommissionRevisions(e.target.value)}
                placeholder="VD: 3, 5, 10"
                className="w-full border-2 border-black bg-gray-50 px-3 py-2 text-sm font-bold text-black tabular-nums focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
              />
            </div>
          </div>
        </div>

        <MemberTierPicker value={memberTier} onChange={setMemberTier} autoTier={autoTier} />

        {/* Tên gói & Mã gói */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
              Tên gói hội viên <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={255}
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder="Ví dụ: Gói Hội Viên Pro 30 Ngày"
              className="w-full border-2 border-black bg-gray-50 px-3 py-2 text-sm font-bold text-black placeholder:font-medium placeholder:text-text-muted focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
              Mã gói (duy nhất) <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={planCode}
              onChange={(e) => setPlanCode(e.target.value.toUpperCase())}
              placeholder="Ví dụ: VIP_PRO_30D"
              className="w-full border-2 border-black bg-gray-50 px-3 py-2 font-mono text-xs font-black uppercase text-black placeholder:font-medium placeholder:text-text-muted focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
            />
          </div>
        </div>

        {/* Giá bán */}
        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
            Giá bán (VND) <span className="text-red-600">*</span>
          </label>
          <MoneyInput
            required
            max={9999999999.99}
            value={basePrice}
            onValueChange={setBasePrice}
            className="w-full border-2 border-black bg-gray-50 px-3 py-2 text-sm font-black text-primary-ink tabular-nums focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black sm:w-64"
          />
        </div>

        {/* Thời hạn gói */}
        <div className="border-2 border-black bg-white p-4 shadow-[2px_2px_0_0_#000]">
          <label className="mb-2.5 block text-xs font-black uppercase tracking-wider text-black">
            Thời hạn sử dụng
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={!isLifetime}
              onClick={() => setIsLifetime(false)}
              className={`flex cursor-pointer items-center justify-between border-2 border-black p-2.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                !isLifetime
                  ? "bg-primary/30 text-black shadow-[2px_2px_0_0_#000]"
                  : "bg-gray-50 text-black hover:bg-primary/15"
              }`}
            >
              <div>
                <p className="text-xs font-black uppercase">Gói có thời hạn</p>
                <p className="text-[11px] font-medium text-text-muted">Nhập số ngày, giờ, phút, giây hiệu lực</p>
              </div>
              {!isLifetime && <Check size={16} strokeWidth={3} className="text-black" aria-hidden="true" />}
            </button>

            <button
              type="button"
              aria-pressed={isLifetime}
              onClick={() => setIsLifetime(true)}
              className={`flex cursor-pointer items-center justify-between border-2 border-black p-2.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
                isLifetime
                  ? "bg-primary/30 text-black shadow-[2px_2px_0_0_#000]"
                  : "bg-gray-50 text-black hover:bg-primary/15"
              }`}
            >
              <div>
                <p className="flex items-center gap-1 text-xs font-black uppercase">
                  <InfinityIcon size={14} aria-hidden="true" /> Gói vĩnh viễn
                </p>
                <p className="text-[11px] font-medium text-text-muted">Không giới hạn thời gian</p>
              </div>
              {isLifetime && <Check size={16} strokeWidth={3} className="text-black" aria-hidden="true" />}
            </button>
          </div>

          {!isLifetime && (
            <div className="mt-3">
              <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
                Thời hạn hiệu lực <span className="text-red-600">*</span>
              </label>
              <SubscriptionDurationFields idPrefix="create-subscription-duration" value={durationDraft} onChange={setDurationDraft} />
              <p className="mt-1 text-[11px] font-medium text-text-muted">
                Tổng thời hạn: {formatDuration(totalDraftSeconds, "chưa nhập")}
              </p>
            </div>
          )}
        </div>

        {/* Mô tả */}
        <div>
          <label className="mb-1 block text-xs font-black uppercase tracking-wide text-black">
            Mô tả quyền lợi gói
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Mô tả chi tiết ưu đãi và quyền lợi của hội viên..."
            className="w-full border-2 border-black bg-gray-50 px-3 py-2 text-sm font-medium text-black placeholder:text-text-muted focus:bg-white focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
          />
        </div>

        {/* Hình ảnh sản phẩm (Ảnh đại diện & Thư viện ảnh) */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="border-2 border-black bg-gray-50 p-3.5 shadow-[2px_2px_0_0_#000]">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-black">
                <ImageIcon size={14} className="text-primary-ink" aria-hidden="true" /> Ảnh đại diện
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

            {(thumbnailPreviewUrl || thumbnailUrl) && (
              <div className="mt-2.5 flex items-center gap-3 border-2 border-black bg-white p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbnailPreviewUrl || thumbnailUrl}
                  alt="Xem trước ảnh đại diện"
                  className="h-12 w-12 shrink-0 border-2 border-black bg-gray-50 object-contain [image-rendering:pixelated]"
                />
                <p className="min-w-0 flex-1 truncate text-xs font-bold text-black">{thumbnailUrl}</p>
                <button
                  type="button"
                  onClick={() => {
                    setThumbnailUrl("");
                    setThumbnailPreviewUrl("");
                  }}
                  aria-label="Xóa ảnh đại diện"
                  className="btn-secondary p-1! shadow-[1px_1px_0_0_#000]"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </div>
            )}

            <input
              type="text"
              value={thumbnailUrl}
              onChange={(e) => {
                setThumbnailUrl(e.target.value);
                setThumbnailPreviewUrl(e.target.value);
              }}
              placeholder="Hoặc dán URL https://... hoặc /images/..."
              className="mt-2.5 w-full border-2 border-black bg-white px-2.5 py-1.5 text-xs font-semibold text-black focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
            />
          </div>

          <div className="border-2 border-black bg-gray-50 p-3.5 shadow-[2px_2px_0_0_#000]">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wide text-black">
                <ImageIcon size={14} className="text-primary-ink" aria-hidden="true" /> Thư viện ảnh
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
                    <Upload size={12} aria-hidden="true" /> Tải nhiều ảnh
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

            {(() => {
              const galleryList = galleryUrlsText
                .split(/[\n,]/)
                .map((u) => u.trim())
                .filter((u) => u.length > 0);
              if (galleryList.length === 0) return null;
              return (
                <div className="mt-2.5 flex flex-wrap gap-2 border-2 border-black bg-white p-2">
                  {galleryList.map((url, idx) => (
                    <div
                      key={idx}
                      className="relative h-12 w-12 overflow-hidden border-2 border-black bg-gray-50"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={url}
                        alt={`Ảnh ${idx + 1}`}
                        className="h-full w-full object-contain [image-rendering:pixelated]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveGalleryUrl(idx)}
                        aria-label={`Xóa ảnh thư viện ${idx + 1}`}
                        className="absolute right-0.5 top-0.5 border border-black bg-black/80 p-0.5 text-white hover:bg-red-600"
                      >
                        <X size={10} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              );
            })()}

            <textarea
              rows={2}
              value={galleryUrlsText}
              onChange={(e) => setGalleryUrlsText(e.target.value)}
              placeholder="Hoặc dán danh sách URL (mỗi dòng 1 link)"
              className="mt-2.5 w-full border-2 border-black bg-white px-2.5 py-1.5 text-xs font-semibold text-black focus:shadow-[2px_2px_0_0_#000] focus:outline-2 focus:outline-offset-2 focus:outline-black"
            />
          </div>
        </div>

        {/* Tags */}
        <CategoryTagSelector
          availableTags={availableTags}
          selectedTagIds={selectedTagIds}
          isLoading={isLoadingTags}
          label="Thẻ phân loại sản phẩm"
          onToggleTag={toggleTag}
          onTagCreated={handleTagCreated}
        />
      </form>
    </StoreModal>
  );
}
