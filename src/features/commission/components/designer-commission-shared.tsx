"use client";

import { revisionQuotaLabel } from "../designerFacts";
import { useEffect, useState } from "react";
import type { CharacterVersionItem } from "@/lib/api/designerCharacters";
import { resolveImageMimeAndExtension, uploadMediaFile } from "@/lib/api/media";
import { createWatermarkedCopy } from "../watermark";
import { getTierLabel, parsePriceBreakdown } from "../config/statusMeta";
import { uploadCommissionDraft, type CommissionManagementDetail } from "../services/management-commission.api";

export const DETAIL_POLL_MS = 30_000;
export const TERMINAL_STATUSES = new Set(["COMPLETED", "CANCELLED", "EXPIRED", "REJECTED"]);

/** Trạng thái designer được nộp bản nháp (UploadCommissionDraftUseCase, CMS-15). */
export const DESIGNER_DRAFTABLE = new Set(["IN_PROGRESS", "INTERNAL_REVISION_REQUIRED"]);

export const STATUS_META: Record<
  string,
  { label: string; hint: string; tone: "todo" | "wait" | "done" | "muted" }
> = {
  IN_PROGRESS: {
    label: "Cần thiết kế",
    hint: "Vẽ nhân vật, lưu phiên bản trong trình vẽ rồi bấm Nộp duyệt nội bộ cho nhân viên.",
    tone: "todo",
  },
  INTERNAL_REVISION_REQUIRED: {
    label: "Cần chỉnh sửa",
    hint: "Chỉnh sửa theo ghi chú kiểm duyệt, lưu phiên bản mới trong trình vẽ rồi nộp lại.",
    tone: "todo",
  },
  INTERNAL_REVIEW: {
    label: "Chờ duyệt nội bộ",
    hint: "Bạn đã nộp một phiên bản và đang chờ Nhân viên kiểm duyệt nội bộ.",
    tone: "wait",
  },
  PREVIEW_DELIVERED: {
    label: "Khách đang xem",
    hint: "Bản xem trước đã được gửi cho khách hàng.",
    tone: "wait",
  },
  AWAITING_ESTIMATE: {
    label: "Cần dự kiến thời gian",
    hint: "Khách đã xác nhận yêu cầu sửa. Nhập thời gian thực hiện trước khi nộp bản sửa.",
    tone: "todo",
  },
  AWAITING_EXTRA_PAYMENT: {
    label: "Chờ khách trả phí",
    hint: "Khách đang thanh toán phí chỉnh sửa bổ sung.",
    tone: "wait",
  },
  COMPLETED: {
    label: "Hoàn thành",
    hint: "Yêu cầu thiết kế đã hoàn thành.",
    tone: "done",
  },
  CANCELLED: {
    label: "Đã hủy",
    hint: "Yêu cầu thiết kế đã bị hủy.",
    tone: "muted",
  },
};

export const statusMeta = (status: string) =>
  STATUS_META[status] ?? { label: status, hint: "", tone: "muted" as const };

const TONE_CHIP: Record<string, string> = {
  todo: "border border-black bg-amber-200 text-black",
  wait: "border border-black bg-sky-200 text-black",
  done: "border border-black bg-primary text-black",
  muted: "border border-black bg-gray-100 text-black",
};

export const SUBMISSION_LABELS: Record<string, string> = {
  PENDING_STAFF_REVIEW: "Chờ duyệt nội bộ",
  STAFF_REJECTED: "Yêu cầu chỉnh sửa",
  STAFF_APPROVED: "Đã gửi khách",
  CUSTOMER_ACCEPTED: "Khách chấp nhận",
};

export const isHttpUrl = (value?: string | null): value is string =>
  Boolean(value && /^https?:\/\//i.test(value));

export const formatCommissionDate = (iso?: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? null
    : date.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
};

export function latestBy<T extends { versionNumber: number }>(
  items: T[],
  predicate: (item: T) => boolean,
) {
  return items.filter(predicate).sort((a, b) => b.versionNumber - a.versionNumber)[0];
}

export function StatusChip({ status }: { status: string }) {
  const meta = statusMeta(status);
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[10px] font-black uppercase ${TONE_CHIP[meta.tone]}`}
    >
      {meta.label}
    </span>
  );
}

/** Hiển thị đầy đủ gói thiết kế, kích thước LED, các tiêu chí khách chọn, mô tả và ảnh tham khảo. */
export function CustomerBriefSpecs({
  detail,
  compact = false,
}: {
  detail: CommissionManagementDetail;
  compact?: boolean;
}) {
  const breakdown = parsePriceBreakdown(detail.priceBreakdownJson);
  const selections = breakdown?.selections ?? [];
  const attachments = (detail.attachments ?? []).filter((att) => isHttpUrl(att.imageUrl));

  return (
    <div className="space-y-3 text-xs text-black">
      <dl className="space-y-1.5 border-2 border-black bg-[#f7fbf8] p-2.5">
        <div className="flex items-center justify-between gap-2">
          <dt className="font-bold text-text-muted">Gói thiết kế</dt>
          <dd className="font-black text-black">{breakdown?.tierName || getTierLabel(detail.tierCode)}</dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="font-bold text-text-muted">Kích thước LED</dt>
          <dd className="font-mono font-black text-black">{detail.targetMatrixDimensions || "Theo mô tả"}</dd>
        </div>
        {detail.maxRevisions !== undefined && (
          <div className="flex items-center justify-between gap-2">
            <dt className="font-bold text-text-muted">Lượt sửa</dt>
            <dd className="font-mono font-black text-black">
              {revisionQuotaLabel(detail.revisionsUsed, detail.maxRevisions, detail.lateBonusRevisions)}
            </dd>
          </div>
        )}
      </dl>

      {selections.length > 0 && (
        <div className="border-2 border-black bg-white p-2.5">
          <p className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-black">
            Tiêu chí khách đã chọn ({selections.length})
          </p>
          <dl className={`space-y-1.5 ${compact ? "max-h-24 overflow-y-auto pr-1" : ""}`}>
            {selections.map((sel, index) => {
              const optionSummary =
                sel.selectedOptions && sel.selectedOptions.length > 0
                  ? sel.selectedOptions.map((o) => o.optionLabel).filter(Boolean).join(", ")
                  : sel.quantity != null
                    ? `${sel.quantity}`
                    : sel.textValue || "—";
              return (
                <div
                  key={`${sel.configId ?? index}`}
                  className="flex items-start justify-between gap-2 border-b border-dashed border-black/15 pb-1 last:border-b-0 last:pb-0"
                >
                  <dt className="font-bold text-text-muted">{sel.ruleName}</dt>
                  <dd className="text-right font-black text-black">{optionSummary}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      )}

      <div>
        <p className="mb-1 text-[11px] font-black uppercase tracking-wider text-text-muted">Mô tả chi tiết</p>
        {detail.description ? (
          <p
            className={`whitespace-pre-wrap break-words text-black ${
              compact ? "max-h-24 overflow-y-auto leading-5" : "text-sm leading-6"
            }`}
          >
            {detail.description}
          </p>
        ) : (
          <p className="text-text-muted">Không có mô tả chi tiết.</p>
        )}
      </div>

      {attachments.length > 0 && (
        <div>
          <p className="mb-1.5 text-[11px] font-black uppercase tracking-wider text-text-muted">
            Ảnh tham khảo ({attachments.length})
          </p>
          <ul className={compact ? "flex flex-wrap gap-2" : "grid grid-cols-3 gap-2"}>
            {attachments.map((att) => (
              <li key={att.attachmentId}>
                <a
                  href={att.imageUrl}
                  target="_blank"
                  rel="noreferrer"
                  title={att.caption ?? "Ảnh tham khảo"}
                  className={`block overflow-hidden border-2 border-black bg-[#f7fbf8] ${
                    compact ? "h-12 w-12" : ""
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={att.imageUrl}
                    alt={att.caption || "Ảnh tham khảo"}
                    loading="lazy"
                    className={compact ? "h-full w-full object-contain" : "aspect-square w-full object-contain"}
                  />
                </a>
                {!compact && att.caption && (
                  <p className="mt-1 truncate text-[11px] font-medium text-text-muted" title={att.caption}>
                    {att.caption}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

async function fetchVersionArtwork(version: CharacterVersionItem): Promise<Blob> {
  if (!isHttpUrl(version.previewGifUrl)) {
    throw new Error("Phiên bản này chưa có ảnh trên kho lưu trữ. Hãy mở trình vẽ và lưu lại phiên bản.");
  }
  const response = await fetch(version.previewGifUrl, { cache: "no-store" });
  if (!response.ok) {
    throw new Error("Không tải được ảnh phiên bản. Hãy mở trình vẽ và lưu lại.");
  }
  return response.blob();
}

async function uploadDraftFile(commissionId: number, file: File): Promise<string> {
  const uploaded = await uploadMediaFile(file, "COMMISSION_DRAFT", commissionId);
  if (uploaded.localPreviewUrl) URL.revokeObjectURL(uploaded.localPreviewUrl);
  if (!uploaded.objectKey) {
    throw new Error("Không nhận được mã bản nháp.");
  }
  return uploaded.objectKey;
}

/** Xem ảnh phiên bản: bản gốc, hoặc bản có watermark mà khách sẽ nhận. */
export function VersionArtwork({ version, commissionId, className }: {
  version: CharacterVersionItem;
  commissionId: number;
  className: string;
}) {
  const [showCustomerCopy, setShowCustomerCopy] = useState(false);
  const [copy, setCopy] = useState<{ versionId: number; url?: string; error?: string }>();
  const current = copy?.versionId === version.versionId ? copy : undefined;

  useEffect(() => {
    if (!showCustomerCopy) return;
    let active = true;
    let url = "";
    fetchVersionArtwork(version)
      .then((artwork) => createWatermarkedCopy(artwork, commissionId))
      .then((blob) => {
        if (!active) return;
        url = URL.createObjectURL(blob);
        setCopy({ versionId: version.versionId, url });
      })
      .catch((failure) => {
        if (active) setCopy({ versionId: version.versionId, error: failure instanceof Error ? failure.message : "Không tạo được bản xem trước." });
      });
    return () => {
      active = false;
      setCopy(undefined);
      if (url) URL.revokeObjectURL(url);
    };
  }, [showCustomerCopy, version, commissionId]);

  const src = showCustomerCopy ? current?.url : version.previewGifUrl;
  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      <div className="flex w-full items-center justify-center">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`v${version.versionNumber}${showCustomerCopy ? ", bản khách xem" : ""}`} className={className} />
        ) : (
          <p role="status" className="flex min-h-32 items-center text-xs font-bold text-slate-200">{current?.error ?? "Đang tạo bản có watermark…"}</p>
        )}
      </div>
      <div className="flex border-2 border-black text-[11px] font-black">
        {([[false, "Bản gốc"], [true, "Bản khách xem"]] as const).map(([value, label]) => (
          <button key={label} type="button" aria-pressed={showCustomerCopy === value} onClick={() => setShowCustomerCopy(value)}
            className={`min-h-8 cursor-pointer px-3 text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${showCustomerCopy === value ? "bg-primary" : "bg-white hover:bg-neutral-100"}`}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Nộp một phiên bản để nhân viên duyệt: tải lên bản gốc cho hệ thống và một bản có watermark cho khách.
 * Khách chỉ nhận bản gốc sau khi chấp nhận.
 */
export async function submitCommissionDraftVersion(params: {
  commissionId: number;
  version: CharacterVersionItem;
  designerNote?: string;
}): Promise<{ versionNumber: number; draftVersion: number }> {
  const { commissionId, version, designerNote } = params;
  const artwork = await fetchVersionArtwork(version);
  const mimeInfo = resolveImageMimeAndExtension(artwork.type, version.previewGifUrl);
  if (!mimeInfo) {
    throw new Error(
      `Định dạng ảnh phiên bản không hợp lệ (${artwork.type || "không xác định"}). Chỉ hỗ trợ GIF, PNG, WEBP hoặc JPG.`,
    );
  }

  const name = `commission-${commissionId}-v${version.versionNumber}`;
  const watermarked = await createWatermarkedCopy(artwork, commissionId);
  const imageUrl = await uploadDraftFile(commissionId, new File([artwork], `${name}.${mimeInfo.ext}`, { type: mimeInfo.mimeType }));
  const watermarkedImageUrl = await uploadDraftFile(commissionId, new File([watermarked], `${name}-watermark.gif`, { type: "image/gif" }));

  const { data } = await uploadCommissionDraft(commissionId, {
    imageUrl,
    watermarkedImageUrl,
    designerNote: designerNote || undefined,
    characterVersionId: version.versionId,
  });

  return { versionNumber: version.versionNumber, draftVersion: data.versionNumber };
}

/** Mở bản có watermark mà khách nhận; bản nộp cũ không có nên không hiện gì. */
export function CustomerCopyLink({ url }: { url?: string | null }) {
  return isHttpUrl(url) ? (
    <a href={url} target="_blank" rel="noreferrer" className="block w-fit text-xs font-black text-primary-ink underline hover:text-black">
      Xem bản có watermark gửi khách
    </a>
  ) : null;
}
