"use client";
import { commissionSlaLabels } from "../deadline";
import { formatCommissionDate as formatDeadline } from "../config/statusMeta";
import { commissionStatusLabel } from "@/features/commission-chat/commission-status";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Grid,
  History,
  Layers,
  Loader2,
  Palette,
  Plus,
  Send,
} from "lucide-react";
import StoreModal from "@/features/store-listing/components/StoreModal";
import {
  fetchCharacterVersionsCached,
  fetchCommissionCharactersCached,
} from "@/features/designer/designer-characters-cache";
import {
  createCommissionCharacter,
  findCommissionCharacter,
  linkedCommissionId,
  studioMatrixSize,
} from "@/features/designer/commission-link";
import { sortVersionsNewestFirst } from "@/features/designer/context/DesignerCharactersContext";
import { hasStudioDraft } from "@/features/designer/studio-draft";
import { getApiErrorMessage } from "@/lib/api/auth";
import {
  formatDesignerApiError,
  type CharacterVersionItem,
  type DesignerCharacterItem,
} from "@/lib/api/designerCharacters";
import { designerCommissionPath, studioPath } from "@/config/routes";
import { commissionErrorMessage } from "../errors";
import {
  getManagementCommission,
  type CommissionManagementDetail,
} from "../services/management-commission.api";
import {
  CustomerBriefSpecs,
  DESIGNER_DRAFTABLE,
  StatusChip,
  SUBMISSION_LABELS,
  formatCommissionDate,
  isHttpUrl,
  latestBy,
  submitCommissionDraftVersion,
  VersionArtwork,
} from "./designer-commission-shared";

interface DesignerCommissionModalProps {
  commissionId: number;
  initialTitle?: string;
  initialStatus?: string;
  initialMatrix?: string | null;
  onClose: () => void;
  onSubmitted?: () => void;
}

/** Modal "Phiên bản & Nộp duyệt nội bộ" cho Designer Commission, đồng bộ layout 2 cột với Nhân vật cửa hàng. */
export default function DesignerCommissionModal({
  commissionId,
  initialTitle,
  initialStatus,
  initialMatrix,
  onClose,
  onSubmitted,
}: DesignerCommissionModalProps) {
  const router = useRouter();
  const [detail, setDetail] = useState<CommissionManagementDetail | null>(null);
  const [character, setCharacter] = useState<DesignerCharacterItem | null | undefined>(undefined);
  const [versions, setVersions] = useState<CharacterVersionItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [creating, setCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitted, setSubmitted] = useState<{ versionNumber: number; draftVersion: number }>();
  const [reloadTick, setReloadTick] = useState(0);
  const submitLock = useRef(false);

  const triggerReload = useCallback(() => setReloadTick((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");

    const detailReq = getManagementCommission(commissionId);

    Promise.all([
      detailReq.then((res) => res.data),
      fetchCommissionCharactersCached({ force: reloadTick > 0 }).catch(
        () => [] as DesignerCharacterItem[],
      ),
      findCommissionCharacter(commissionId).catch(() => null),
    ])
      .then(async ([commDetail, commList, linked]) => {
        if (!active) return;
        setDetail(commDetail);

        const found =
          linked ??
          commList.find(
            (c) =>
              c.characterType === "COMMISSION" &&
              (c.commissionId ?? linkedCommissionId(c.description)) === commissionId,
          ) ??
          null;
        setCharacter(found);

        if (found) {
          const sorted = sortVersionsNewestFirst(
            await fetchCharacterVersionsCached(found.characterId, { force: reloadTick > 0 }),
          );
          if (!active) return;
          setVersions(sorted);
          if (sorted.length > 0) {
            setSelectedId((prev) =>
              prev && sorted.some((v) => v.versionId === prev) ? prev : sorted[0].versionId,
            );
          } else {
            setSelectedId(undefined);
          }
        } else {
          setVersions([]);
          setSelectedId(undefined);
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(
          getApiErrorMessage(err, "Không thể tải chi tiết yêu cầu thiết kế này."),
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      detailReq.cancel();
    };
  }, [commissionId, reloadTick]);

  const activeStatus = detail?.status ?? initialStatus ?? "IN_PROGRESS";
  const draftable = DESIGNER_DRAFTABLE.has(activeStatus);
  const matrix = studioMatrixSize(detail?.targetMatrixDimensions ?? initialMatrix ?? undefined);
  const submissions = detail?.submissions ?? [];
  const rejected =
    activeStatus === "INTERNAL_REVISION_REQUIRED"
      ? latestBy(submissions, (s) => s.status === "STAFF_REJECTED")
      : undefined;
  const submittedUrls = new Map(submissions.map((s) => [s.imageUrl, s.versionNumber]));

  const selectedVersion = versions.find((v) => v.versionId === selectedId) ?? versions[0];
  const latestVersion = versions[0];
  const nextVersionNumber = (latestVersion?.versionNumber ?? 0) + 1;
  const hasDraft = character ? hasStudioDraft(character.characterId) : false;

  const studioUrl = character ? studioPath(character.characterId) : null;
  const createVersionUrl = studioUrl ? `${studioUrl}?newVersion=1` : null;

  const handleCreateCharacter = async () => {
    if (!detail || creating) return;
    setCreating(true);
    setSubmitError("");
    try {
      const created = await createCommissionCharacter(detail);
      onClose();
      router.push(studioPath(created.characterId));
    } catch (err) {
      setSubmitError(
        formatDesignerApiError(err, "Không tạo được nhân vật cho yêu cầu thiết kế."),
      );
      setCreating(false);
    }
  };

  const handleSubmitDraft = async () => {
    if (!detail || !selectedVersion || submitLock.current) return;
    if (!character || character.characterType !== "COMMISSION") {
      setSubmitError("Chỉ được nộp bản vẽ từ phiên bản của nhân vật thuộc yêu cầu thiết kế.");
      return;
    }
    const trimmedNote = note.trim();
    if (trimmedNote.length > 2000) {
      setSubmitError("Ghi chú tối đa 2000 ký tự.");
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await submitCommissionDraftVersion({
        commissionId: detail.commissionId,
        version: selectedVersion,
        designerNote: trimmedNote,
      });
      setSubmitted(result);
      setNote("");
      triggerReload();
      onSubmitted?.();
    } catch (err) {
      setSubmitError(commissionErrorMessage(err, "Không nộp được phiên bản này."));
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const continueLabel = hasDraft
    ? "Tiếp tục vẽ bản nháp"
    : latestVersion
      ? `Chỉnh sửa v${latestVersion.versionNumber}`
      : "Mở trình vẽ vẽ v1";

  const canSubmit = Boolean(detail && draftable && selectedVersion && !submitting && !loading);

  return (
    <StoreModal
      onClose={onClose}
      title={detail?.title ?? initialTitle ?? `Yêu cầu thiết kế #${commissionId}`}
      badge={`Yêu cầu #${commissionId}`}
      icon={<Palette className="h-5 w-5" aria-hidden="true" />}
      description={`Khổ LED: ${detail?.targetMatrixDimensions ?? initialMatrix ?? matrix}${
        detail?.customerName ? ` · Khách: ${detail.customerName}` : ""
      }${detail?.assignedStaffName ? ` · Nhân viên: ${detail.assignedStaffName}` : ""}`}
      size="xl"
      busy={submitting || creating}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting || creating}
              className="btn-secondary text-xs font-black uppercase"
            >
              Đóng
            </button>
            <Link
              href={designerCommissionPath(commissionId)}
              onClick={onClose}
              className="btn-secondary inline-flex items-center gap-1.5 text-xs font-black uppercase"
            >
              <ExternalLink size={14} /> Mở trang đầy đủ
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!loading && character === null && (
              <button
                type="button"
                onClick={() => void handleCreateCharacter()}
                disabled={creating || !detail}
                className="btn-primary inline-flex items-center gap-2 text-xs font-black uppercase"
              >
                {creating ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Palette size={14} />
                )}
                {creating ? "Đang tạo…" : "Tạo nhân vật & Vẽ ngay"}
              </button>
            )}

            {studioUrl && (
              <Link
                href={studioUrl}
                onClick={onClose}
                className="btn-secondary inline-flex items-center gap-1.5 text-xs font-black uppercase"
              >
                <Palette size={14} /> {continueLabel}
              </Link>
            )}

            {createVersionUrl && versions.length > 0 && (
              <Link
                href={createVersionUrl}
                onClick={onClose}
                className="btn-secondary inline-flex items-center gap-1.5 text-xs font-black uppercase"
              >
                <Plus size={14} /> Tạo thêm v{nextVersionNumber}
              </Link>
            )}

            {character && (
              <button
                type="button"
                onClick={() => void handleSubmitDraft()}
                disabled={!canSubmit}
                title={
                  !draftable
                    ? "Chỉ nộp được khi đơn ở trạng thái Cần thiết kế hoặc Cần chỉnh sửa"
                    : !selectedVersion
                      ? "Cần lưu ít nhất 1 phiên bản trong trình vẽ trước khi nộp duyệt"
                      : `Nộp v${selectedVersion.versionNumber} để nhân viên duyệt nội bộ`
                }
                className="btn-primary inline-flex items-center gap-2 text-xs font-black uppercase disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Đang nộp…
                  </>
                ) : selectedVersion ? (
                  <>
                    <Send size={14} /> Nộp duyệt nội bộ (v{selectedVersion.versionNumber})
                  </>
                ) : (
                  <>
                    <Send size={14} /> Chưa có bản để nộp
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4 text-sm text-black">
        {/* Status strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-2 border-black bg-[#f7fbf8] px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip status={activeStatus} />
            {hasDraft && (
              <span className="border border-black bg-amber-200 px-2 py-0.5 text-[10px] font-black uppercase text-black">
                Có bản nháp vẽ dở
              </span>
            )}
          </div>
          {formatCommissionDate(detail?.slaDueAt) && (
            <span className="font-mono text-[11px] font-bold text-text-muted">
              {commissionSlaLabels(detail?.status).deadline}: <strong className="text-black">{formatDeadline(detail?.slaDueAt, true)}</strong>
            </span>
          )}
        </div>

        {activeStatus === "AWAITING_ESTIMATE" && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-black bg-amber-100 p-3 text-xs font-bold text-black">
            <span>
              Khách đã xác nhận yêu cầu chỉnh sửa. Hãy nhập dự kiến thời gian thực hiện trước khi vẽ và nộp lại.
            </span>
            <Link
              href={designerCommissionPath(commissionId)}
              onClick={onClose}
              className="btn-primary inline-flex shrink-0 items-center gap-1 px-3 py-1.5 text-[11px] font-black uppercase"
            >
              Nhập dự kiến thời gian →
            </Link>
          </div>
        )}

        {rejected?.staffReviewNote && (
          <div className="border-2 border-black border-l-8 border-l-amber-500 bg-amber-50 p-3 text-xs text-black">
            <p className="flex items-center gap-1.5 font-black uppercase">
              <AlertTriangle size={14} /> Ghi chú yêu cầu sửa bản nộp #{rejected.versionNumber}
              {rejected.reviewerStaffName ? ` · ${rejected.reviewerStaffName}` : ""}
            </p>
            <p className="mt-1 whitespace-pre-wrap break-words font-medium">{rejected.staffReviewNote}</p>
          </div>
        )}

        {submitted && (
          <div
            role="status"
            className="flex items-center gap-2.5 border-2 border-black bg-[#eef8f0] p-3 text-xs font-bold text-black"
          >
            <CheckCircle2 size={16} className="shrink-0 text-primary-ink" />
            <span>
              Đã nộp phiên bản v{submitted.versionNumber} (bản nộp #{submitted.draftVersion}) để nhân viên duyệt nội bộ!
            </span>
          </div>
        )}

        {loadError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 border-2 border-black bg-red-50 p-3 text-xs font-bold text-red-700"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={triggerReload}
              className="btn-secondary px-2.5 py-1 text-[11px] font-black uppercase"
            >
              Thử lại
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center gap-2 text-xs font-bold text-text-muted">
            <Loader2 size={18} className="animate-spin text-primary-ink" />
            <span>Đang tải phiên bản &amp; thông tin yêu cầu...</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* LEFT COLUMN: Artwork Preview + Customer Brief */}
            <div className="flex min-w-0 flex-col gap-3 lg:col-span-7">
              <div className="flex min-h-[220px] flex-col items-center justify-center border-2 border-black bg-[#090d14] p-4 text-center shadow-[4px_4px_0_0_#000]">
                <div className="mb-2 flex w-full flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 border border-black bg-white px-2 py-0.5 font-mono text-[10px] font-black text-black">
                      <Grid size={10} /> {matrix}
                    </span>
                    {selectedVersion && (
                      <span className="border border-black bg-primary px-2 py-0.5 font-mono text-[10px] font-black text-black">
                        v{selectedVersion.versionNumber}
                        {selectedVersion.versionId === latestVersion?.versionId ? " · Mới nhất" : ""}
                      </span>
                    )}
                  </div>
                  {selectedVersion && submittedUrls.has(selectedVersion.previewGifUrl) && (
                    <span className="border border-black bg-sky-200 px-2 py-0.5 text-[10px] font-black uppercase text-black">
                      Đã nộp (#{submittedUrls.get(selectedVersion.previewGifUrl)})
                    </span>
                  )}
                </div>

                {selectedVersion && isHttpUrl(selectedVersion.previewGifUrl) ? (
                  <VersionArtwork
                    version={selectedVersion}
                    commissionId={commissionId}
                    className="max-h-48 w-full object-contain [image-rendering:pixelated]"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 py-6 text-slate-400">
                    <Palette size={30} className="opacity-60" />
                    <p className="text-xs font-bold text-slate-200">
                      {character === null
                        ? "Yêu cầu này chưa tạo tệp nhân vật."
                        : "Chưa có phiên bản hoàn thiện nào."}
                    </p>
                    <p className="max-w-xs text-[11px] text-slate-400">
                      {character === null
                        ? 'Bấm "Tạo nhân vật & Vẽ ngay" bên dưới để mở trình vẽ điểm ảnh.'
                        : 'Bấm nút "Mở trình vẽ..." bên dưới, vẽ và bấm Lưu v1 để nộp nhân viên.'}
                    </p>
                  </div>
                )}

                {selectedVersion && (
                  <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-300">
                    <span>{selectedVersion.frameCount ?? 1} frames</span>
                    <span>•</span>
                    <span>
                      {selectedVersion.byteSize
                        ? `${Math.max(1, Math.round(selectedVersion.byteSize / 1024))} KB`
                        : "—"}
                    </span>
                    <span>•</span>
                    <span>{new Date(selectedVersion.createdAt).toLocaleString("vi-VN")}</span>
                  </div>
                )}
              </div>

              {/* Customer Brief */}
              {detail && (
                <div className="border-2 border-black bg-white p-3">
                  <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-black">
                    <ClipboardList size={13} /> Yêu cầu của khách
                  </h3>
                  <CustomerBriefSpecs detail={detail} compact />
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Version Selector + Always-Visible Submit Box */}
            <div className="flex min-w-0 flex-col gap-3 lg:col-span-5">
              <div className="border-2 border-black bg-[#f7fbf8] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-black">
                    <Layers size={13} /> Chọn phiên bản ({versions.length})
                  </h3>
                  <span className="text-[10px] font-bold uppercase text-text-muted">Mới nhất trước</span>
                </div>

                {versions.length === 0 ? (
                  <p className="border border-dashed border-black/40 bg-white p-3 text-center text-xs font-medium text-text-muted">
                    Chưa có phiên bản nào được lưu.
                  </p>
                ) : (
                  <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                    {versions.map((ver, idx) => {
                      const isSelected = ver.versionId === selectedVersion?.versionId;
                      const submittedAs = submittedUrls.get(ver.previewGifUrl);
                      return (
                        <button
                          key={ver.versionId}
                          type="button"
                          onClick={() => {
                            setSelectedId(ver.versionId);
                            setSubmitError("");
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2.5 border-2 p-2 text-left transition ${
                            isSelected
                              ? "border-black bg-[#eef8f0] shadow-[2px_2px_0_0_#000]"
                              : "border-black/25 bg-white hover:border-black"
                          }`}
                        >
                          <div className="h-10 w-10 shrink-0 overflow-hidden border-2 border-black bg-[#090d14]">
                            {isHttpUrl(ver.previewGifUrl) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={ver.previewGifUrl}
                                alt={`v${ver.versionNumber}`}
                                className="h-full w-full object-contain [image-rendering:pixelated]"
                              />
                            ) : (
                              <div className="grid h-full place-items-center text-[9px] text-slate-400">
                                No Img
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1">
                              <span className="font-mono text-xs font-black text-black">
                                v{ver.versionNumber}
                              </span>
                              {idx === 0 && (
                                <span className="border border-black bg-primary px-1.5 py-0.5 text-[9px] font-black uppercase text-black">
                                  Mới nhất
                                </span>
                              )}
                              {isSelected && (
                                <span className="inline-flex items-center gap-0.5 border border-black bg-emerald-200 px-1.5 py-0.5 text-[9px] font-black uppercase text-black">
                                  <CheckCircle2 size={9} /> Đang chọn
                                </span>
                              )}
                              {submittedAs !== undefined && (
                                <span className="border border-black bg-sky-200 px-1.5 py-0.5 text-[9px] font-black uppercase text-black">
                                  Đã nộp #{submittedAs}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-[10px] font-medium text-text-muted">
                              {new Date(ver.createdAt).toLocaleDateString("vi-VN")} · {ver.frameCount ?? 1} frames
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Always-visible Staff Submission Box */}
              <div className="border-2 border-black bg-[#eef8f0] p-3">
                <h3 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-black">
                  <Send size={13} /> Nộp duyệt nội bộ cho nhân viên
                </h3>

                {!draftable ? (
                  <p className="text-xs font-medium text-black">
                    Đơn đang ở trạng thái <strong>{commissionStatusLabel(activeStatus)}</strong> nên tạm khóa nộp bản nháp mới. Bạn vẫn có thể mở trình vẽ để vẽ tiếp.
                  </p>
                ) : versions.length === 0 ? (
                  <p className="text-xs font-medium text-black">
                    Hãy mở trình vẽ điểm ảnh và bấm <strong>Lưu v1</strong>, sau đó quay lại đây bấm nút{" "}
                    <strong>Nộp duyệt nội bộ</strong> bên dưới.
                  </p>
                ) : (
                  <>
                    <label
                      htmlFor="modal-designer-note"
                      className="mb-1 block text-[11px] font-bold text-black/80"
                    >
                      Ghi chú gửi nhân viên (không bắt buộc)
                    </label>
                    <textarea
                      id="modal-designer-note"
                      rows={2}
                      maxLength={2000}
                      value={note}
                      disabled={submitting}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Ví dụ: Đã hoàn thiện hoạt ảnh theo yêu cầu, nhờ nhân viên duyệt..."
                      className="w-full border-2 border-black bg-white px-2.5 py-1.5 text-xs font-medium text-black focus:shadow-[2px_2px_0_0_#000] focus:outline-none"
                    />
                  </>
                )}

                {submitError && (
                  <p role="alert" className="mt-1.5 text-xs font-bold text-red-700">
                    {submitError}
                  </p>
                )}
              </div>

              {/* Recent Submissions Summary */}
              {submissions.length > 0 && (
                <div className="border-2 border-black bg-white p-3">
                  <h3 className="mb-1.5 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-black">
                    <History size={13} /> Lịch sử đã nộp ({submissions.length})
                  </h3>
                  <ul className="max-h-24 space-y-1 overflow-y-auto text-[11px]">
                    {[...submissions]
                      .sort((a, b) => b.versionNumber - a.versionNumber)
                      .map((sub) => (
                        <li key={sub.submissionId} className="flex items-center justify-between gap-2">
                          <span className="font-bold text-black">Bản nộp #{sub.versionNumber}</span>
                          <span className="font-medium text-text-muted">
                            {SUBMISSION_LABELS[sub.status] ?? sub.status}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </StoreModal>
  );
}

